import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { listVisibleServiceRecords, getVehicleAccess } from "@/lib/authz";

const lineSchema = z.object({
  type: z.enum(["PART","MATERIAL","LABOR","OTHER"]),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).optional().nullable(),
  quantity: z.number().positive().max(100000).default(1),
  unit: z.string().trim().max(30).optional().nullable(),
  unitPrice: z.number().min(0).max(100000000)
});
const schema = z.object({
  title: z.string().trim().min(1).max(160),
  complaint: z.string().trim().max(5000).optional().nullable(),
  workPerformed: z.string().trim().max(10000).optional().nullable(),
  status: z.enum(["NEW","DIAGNOSIS","WAITING","IN_PROGRESS","COMPLETED","CANCELLED"]).default("NEW"),
  receivedAt: z.string().datetime().optional().nullable(),
  completedAt: z.string().datetime().optional().nullable(),
  odometerKm: z.number().int().min(0).max(10000000).optional().nullable(),
  warrantyUntil: z.string().datetime().optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable(),
  lines: z.array(lineSchema).max(100).default([])
});

export async function GET(_request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  try { return NextResponse.json({ records: await listVisibleServiceRecords(vehicleId, session.user.id) }); }
  catch { return NextResponse.json({ error: "Vozidlo nebylo nalezeno nebo k němu nemáte přístup." }, { status: 404 }); }
}

export async function POST(request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access) return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte údaje servisního záznamu a položek." }, { status: 400 });
  const data = parsed.data;
  const record = await prisma.$transaction(async tx => {
    const created = await tx.serviceRecord.create({
      data: {
        vehicleId, authorId: session.user!.id, title: data.title, complaint: data.complaint || null,
        workPerformed: data.workPerformed || null, status: data.status,
        receivedAt: data.receivedAt ? new Date(data.receivedAt) : null,
        completedAt: data.completedAt ? new Date(data.completedAt) : null,
        odometerKm: data.odometerKm ?? null,
        warrantyUntil: data.warrantyUntil ? new Date(data.warrantyUntil) : null,
        notes: data.notes || null,
        lines: { create: data.lines.map(line => ({
          type: line.type, name: line.name, description: line.description || null,
          quantity: line.quantity, unit: line.unit || null, unitPrice: line.unitPrice,
          totalPrice: Math.round(line.quantity * line.unitPrice * 100) / 100
        })) }
      },
      select: { id: true, title: true, authorId: true }
    });
    await tx.auditLog.create({ data: { userId: session.user!.id, vehicleId, action: "SERVICE_RECORD_CREATED", entityType: "ServiceRecord", entityId: created.id } });
    return created;
  });
  return NextResponse.json({ record }, { status: 201 });
}
