import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireVehicleOwner } from "@/lib/authz";

type Context = { params: Promise<{ vehicleId: string; memberId: string }> };

export async function DELETE(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId, memberId } = await context.params;
  try { await requireVehicleOwner(vehicleId, session.user.id); }
  catch { return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 }); }

  const member = await prisma.vehicleMember.findFirst({ where: { id: memberId, vehicleId }, select: { id: true } });
  if (!member) return NextResponse.json({ error: "Pozvánka nebo přístup nebyly nalezeny." }, { status: 404 });
  await prisma.$transaction([
    prisma.vehicleMember.delete({ where: { id: memberId } }),
    prisma.auditLog.create({ data: { userId: session.user.id, vehicleId, action: "MECHANIC_ACCESS_REVOKED", entityType: "VehicleMember", entityId: memberId } })
  ]);
  return NextResponse.json({ success: true });
}
