import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ invitationId: string }> };

export async function POST(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { invitationId } = await context.params;
  const invitation = await prisma.vehicleMember.findFirst({
    where: { id: invitationId, userId: session.user.id, acceptedAt: null, role: "MECHANIC" },
    select: { id: true, vehicleId: true }
  });
  if (!invitation) return NextResponse.json({ error: "Pozvánka nebyla nalezena nebo už byla vyřízena." }, { status: 404 });
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.vehicleMember.updateMany({
      where: { id: invitation.id, userId: session.user!.id, acceptedAt: null },
      data: { acceptedAt: new Date() }
    });
    if (result.count !== 1) return false;
    await tx.auditLog.create({
      data: { userId: session.user!.id, vehicleId: invitation.vehicleId, action: "MECHANIC_INVITATION_ACCEPTED", entityType: "VehicleMember", entityId: invitation.id }
    });
    return true;
  });
  if (!updated) return NextResponse.json({ error: "Pozvánka už byla vyřízena." }, { status: 409 });
  return NextResponse.json({ success: true });
}
