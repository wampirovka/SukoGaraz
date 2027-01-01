import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const vehicleSchema = z.object({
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
  fuelType: z.enum(["PETROL","DIESEL","LPG","CNG","ELECTRIC","HYBRID","OTHER"]).default("OTHER"),
  transmission: z.string().trim().max(60).optional().nullable(),
  drivetrain: z.string().trim().max(60).optional().nullable(),
  acquiredAt: z.string().datetime().optional().nullable(),
  initialOdometerKm: z.number().int().min(0).max(10000000).optional().nullable(),
  currentOdometerKm: z.number().int().min(0).max(10000000).optional().nullable(),
  color: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable()
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const vehicles = await prisma.vehicle.findMany({
    where: { OR: [{ ownerId: session.user.id }, { members: { some: { userId: session.user.id, acceptedAt: { not: null } } } }] },
    select: { id: true, ownerId: true, make: true, model: true, year: true, registrationNumber: true, fuelType: true, currentOdometerKm: true },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ vehicles });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = vehicleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zkontrolujte povinnou značku a model a ostatní údaje." }, { status: 400 });
  const data = parsed.data;
  const vehicle = await prisma.vehicle.create({
    data: {
      ...data,
      owner: { connect: { id: session.user.id } },
      generation: data.generation || null, vin: data.vin?.toUpperCase() || null,
      registrationNumber: data.registrationNumber?.toUpperCase() || null,
      acquiredAt: data.acquiredAt ? new Date(data.acquiredAt) : null
    },
    select: { id: true, make: true, model: true }
  });
  return NextResponse.json({ vehicle }, { status: 201 });
}
