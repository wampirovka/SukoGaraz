import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";
import { canManageServiceRecord } from "@/lib/access-policy";

type Context = { params: Promise<{ vehicleId: string; serviceId: string }> };
const schema = z.object({
  title: z.string().trim().min(1).max(160),
  complaint: z.string().trim().max(5000).nullable().optional(),
  workPerformed: z.string().trim().max(10000).nullable().optional(),
  status: z.enum(["NEW","DIAGNOSIS","WAITING","IN_PROGRESS","COMPLETED","CANCELLED"]),
  odometerKm: z.number().int().min(0).max(10000000).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional()
});

export async function PATCH(request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId, serviceId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access) return NextResponse.json({ error: "Záznam nebyl nalezen." }, { status: 404 });
  const existing = await prisma.serviceRecord.findFirst({ where: { id: serviceId, vehicleId }, select: { id: true, authorId: true } });
  if (!existing || !canManageServiceRecord(access.role, session.user.id, existing.authorId)) {
    return NextResponse.json({ error: "Tento servisní záznam nemůžete upravovat." }, { status: 404 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte zadané údaje." }, { status: 400 });
  const record = await prisma.$transaction(async tx => {
    const updated = await tx.serviceRecord.update({ where: { id: serviceId }, data: parsed.data });
    await tx.auditLog.create({ data: { userId: session.user!.id, vehicleId, action: "SERVICE_RECORD_UPDATED", entityType: "ServiceRecord", entityId: serviceId } });
    return updated;
  });
  return NextResponse.json({ record });
}
