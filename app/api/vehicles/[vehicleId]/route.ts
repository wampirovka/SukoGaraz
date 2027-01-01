import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";

const schema = z.object({
  make: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(80),
  generation: z.string().trim().max(80).optional().nullable(),
  year: z.number().int().min(1886).max(new Date().getFullYear() + 2).optional().nullable(),
  vin: z.string().trim().max(32).optional().nullable(),
  registrationNumber: z.string().trim().max(20).optional().nullable(),
  bodyType: z.string().trim().max(60).optional().nullable(),
  engine: z.string().trim().max(100).optional().nullable(),
  engineCapacityCc: z.number().int().min(1).max(20000).optional().nullable(),
  powerKw: z.number().int().min(1).max(3000).optional().nullable(),
  fuelType: z.enum(["PETROL","DIESEL","LPG","CNG","ELECTRIC","HYBRID","OTHER"]),
  transmission: z.string().trim().max(60).optional().nullable(),
  drivetrain: z.string().trim().max(60).optional().nullable(),
  acquiredAt: z.string().datetime().optional().nullable(),
  initialOdometerKm: z.number().int().min(0).max(10000000).optional().nullable(),
  currentOdometerKm: z.number().int().min(0).max(10000000).optional().nullable(),
  color: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable()
});

type Context = { params: Promise<{ vehicleId: string }> };

export async function GET(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access) return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 });
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  return NextResponse.json({ vehicle, role: access.role });
}

export async function PATCH(request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Nemáte oprávnění upravovat toto vozidlo." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte zadané údaje." }, { status: 400 });
  const data = parsed.data;
  const vehicle = await prisma.vehicle.update({
    where: { id: vehicleId },
    data: { ...data, vin: data.vin?.toUpperCase() || null, registrationNumber: data.registrationNumber?.toUpperCase() || null, acquiredAt: data.acquiredAt ? new Date(data.acquiredAt) : null }
  });
  return NextResponse.json({ vehicle });
}

export async function DELETE(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access || access.role !== "OWNER") return NextResponse.json({ error: "Nemáte oprávnění smazat toto vozidlo." }, { status: 404 });
  await prisma.vehicle.delete({ where: { id: vehicleId } });
  return NextResponse.json({ success: true });
}
