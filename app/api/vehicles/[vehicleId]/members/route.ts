import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireVehicleOwner } from "@/lib/authz";

type Context = { params: Promise<{ vehicleId: string }> };
const inviteSchema = z.object({ email: z.string().trim().email().max(254) });

export async function GET(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  try { await requireVehicleOwner(vehicleId, session.user.id); }
  catch { return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 }); }
  const members = await prisma.vehicleMember.findMany({
    where: { vehicleId },
    select: { id: true, role: true, invitedAt: true, acceptedAt: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { invitedAt: "desc" }
  });
  return NextResponse.json({ members });
}

export async function POST(request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  try { await requireVehicleOwner(vehicleId, session.user.id); }
  catch { return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 }); }

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Zadejte platnou e-mailovou adresu." }, { status: 400 });

  const email = parsed.data.email.toLowerCase();
  const invitedUser = await prisma.user.findUnique({ where: { email }, select: { id: true, emailVerified: true } });
  if (!invitedUser || !invitedUser.emailVerified) {
    return NextResponse.json({ error: "Účet s ověřeným e-mailem nebyl nalezen. Mechanik se musí nejprve zaregistrovat a ověřit e-mail." }, { status: 404 });
  }
  if (invitedUser.id === session.user.id) return NextResponse.json({ error: "Sám sebe jako mechanika pozvat nemůžete." }, { status: 400 });

  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { make: true, model: true } });
  if (!vehicle) return NextResponse.json({ error: "Vozidlo nebylo nalezeno." }, { status: 404 });

  const existing = await prisma.vehicleMember.findUnique({ where: { vehicleId_userId: { vehicleId, userId: invitedUser.id } } });
  if (existing) {
    if (existing.acceptedAt) return NextResponse.json({ error: "Tento uživatel už má k vozidlu přístup." }, { status: 409 });
    return NextResponse.json({ error: "Pozvánka tomuto uživateli už čeká na přijetí." }, { status: 409 });
  }

  const member = await prisma.$transaction(async (tx) => {
    const created = await tx.vehicleMember.create({
      data: { vehicleId, userId: invitedUser.id, role: "MECHANIC" },
      select: { id: true, invitedAt: true, acceptedAt: true, user: { select: { name: true, email: true } } }
    });
    await tx.notification.create({
      data: { userId: invitedUser.id, kind: "IN_APP", title: "Pozvánka do SukoGaráže", body: `Byli jste pozváni jako mechanik k vozidlu ${vehicle.make} ${vehicle.model}. Pozvánku najdete ve své garáži.` }
    });
    await tx.auditLog.create({
      data: { userId: session.user!.id, vehicleId, action: "MECHANIC_INVITED", entityType: "VehicleMember", entityId: created.id }
    });
    return created;
  });
  return NextResponse.json({ member }, { status: 201 });
}
