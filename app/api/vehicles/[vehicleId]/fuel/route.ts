import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";

const schema = z.object({
  occurredAt: z.string().datetime(),
  odometerKm: z.number().int().min(0).max(10000000),
  fuelType: z.enum(["PETROL","DIESEL","LPG","CNG","ELECTRIC","HYBRID","OTHER"]),
  quantity: z.number().positive().max(100000),
  unit: z.enum(["LITER","KWH","KG","M3"]),
  unitPrice: z.number().positive().max(1000000).optional().nullable(),
  totalPrice: z.number().positive().max(100000000).optional().nullable(),
  isFull: z.boolean().default(false),
  station: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(3000).optional().nullable()
}).refine(v => {
  if (v.fuelType === "ELECTRIC") return v.unit === "KWH";
  if (["PETROL","DIESEL","LPG"].includes(v.fuelType)) return v.unit === "LITER";
  if (v.fuelType === "CNG") return v.unit === "KG" || v.unit === "M3";
  return true;
}, { message: "Jednotka neodpovídá zvolenému palivu." });

export async function GET(_request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  try {
    const access = await getVehicleAccess(vehicleId, session.user.id);
    if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Tankování a jeho ceny jsou dostupné pouze majiteli." }, { status: 404 });
    const [entries, vehicle] = await Promise.all([
      prisma.fuelEntry.findMany({ where: { vehicleId }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] }),
      prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { initialOdometerKm: true, currentOdometerKm: true, fuelType: true } })
    ]);
    return NextResponse.json({ entries, vehicle });
  } catch {
    return NextResponse.json({ error: "Vozidlo nebylo nalezeno nebo k němu nemáte přístup." }, { status: 404 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Tankování může zapisovat pouze majitel." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte údaje tankování a jednotku energie." }, { status: 400 });
  const data = parsed.data;
  const date = new Date(data.occurredAt);
  const created = await prisma.$transaction(async tx => {
    const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId }, select: { currentOdometerKm: true } });
    if (!vehicle) throw new Error("NOT_FOUND");
    const latest = await tx.fuelEntry.findFirst({ where: { vehicleId }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }], select: { occurredAt: true, odometerKm: true } });
    if (latest && data.odometerKm < latest.odometerKm) throw new Error("ODOMETER_DECREASE");
    if (latest && date < latest.occurredAt) throw new Error("DATE_BEFORE_LATEST");
    const entry = await tx.fuelEntry.create({
      data: {
        vehicleId, occurredAt: date, odometerKm: data.odometerKm, fuelType: data.fuelType,
        quantity: data.quantity, unit: data.unit, unitPrice: data.unitPrice ?? null,
        totalPrice: data.totalPrice ?? (data.unitPrice != null ? data.quantity * data.unitPrice : null),
        isFull: data.isFull, station: data.station || null, notes: data.notes || null
      }
    });
    if (!vehicle.currentOdometerKm || data.odometerKm > vehicle.currentOdometerKm) {
      await tx.vehicle.update({ where: { id: vehicleId }, data: { currentOdometerKm: data.odometerKm } });
    }
    await tx.auditLog.create({ data: { userId: session.user!.id, vehicleId, action: "FUEL_ENTRY_CREATED", entityType: "FuelEntry", entityId: entry.id } });
    return entry;
  }).catch(error => {
    if (error instanceof Error && error.message === "ODOMETER_DECREASE") throw error;
    if (error instanceof Error && error.message === "DATE_BEFORE_LATEST") throw error;
    throw error;
  }).catch(error => {
    if (error instanceof Error && error.message === "ODOMETER_DECREASE") return { error: "Tachometr nesmí být nižší než u posledního záznamu." } as const;
    if (error instanceof Error && error.message === "DATE_BEFORE_LATEST") return { error: "Datum tankování je starší než poslední evidovaný záznam." } as const;
    throw error;
  });
  if ("error" in created) return NextResponse.json(created, { status: 400 });
  return NextResponse.json({ entry: created }, { status: 201 });
}
