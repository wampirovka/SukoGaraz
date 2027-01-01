import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const invitations = await prisma.vehicleMember.findMany({
    where: { userId: session.user.id, acceptedAt: null, role: "MECHANIC" },
    select: { id: true, invitedAt: true, vehicle: { select: { id: true, make: true, model: true, year: true, registrationNumber: true, owner: { select: { name: true, email: true } } } } },
    orderBy: { invitedAt: "desc" }
  });
  return NextResponse.json({ invitations });
}
