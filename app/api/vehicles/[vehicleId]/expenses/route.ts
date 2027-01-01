import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";

const schema = z.object({
  occurredAt: z.string().datetime(),
  category: z.enum(["INSURANCE","MOT","EMISSIONS","TIRES","WASH","HIGHWAY_VIGNETTE","PARKING","TOLL","CLEANING","OTHER"]),
  title: z.string().trim().min(1).max(160),
  amount: z.number().min(0).max(100000000),
  notes: z.string().trim().max(5000).optional().nullable()
});

export async function GET(_request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Náklady jsou dostupné pouze majiteli." }, { status: 404 });
  const expenses = await prisma.vehicleExpense.findMany({ where: { vehicleId }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json({ expenses });
}

export async function POST(request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Náklady může zapisovat pouze majitel." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte datum, kategorii, název a částku." }, { status: 400 });
  const data = parsed.data;
  const expense = await prisma.$transaction(async tx => {
    const created = await tx.vehicleExpense.create({ data: {
      vehicleId, authorId: session.user!.id, occurredAt: new Date(data.occurredAt),
      category: data.category, title: data.title, amount: data.amount, notes: data.notes || null
    }});
    await tx.auditLog.create({ data: { userId: session.user!.id, vehicleId, action: "VEHICLE_EXPENSE_CREATED", entityType: "VehicleExpense", entityId: created.id } });
    return created;
  });
  return NextResponse.json({ expense }, { status: 201 });
}
