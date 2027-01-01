import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import { serviceLineAuthorWhere } from "@/lib/access-policy";

export type VehicleAccess = { vehicleId: string; userId: string; role: "OWNER" | "MECHANIC" };

export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/prihlaseni");
  return session.user.id;
}

/** Resolve access from the database on every request. Never trust a browser-supplied role. */
export async function getVehicleAccess(vehicleId: string, userId: string): Promise<VehicleAccess | null> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: {
      id: true,
      ownerId: true,
      members: {
        where: { userId, acceptedAt: { not: null }, role: "MECHANIC" },
        select: { userId: true },
        take: 1
      }
    }
  });
  if (!vehicle) return null;
  if (vehicle.ownerId === userId) return { vehicleId, userId, role: "OWNER" };
  if (vehicle.members.length > 0) return { vehicleId, userId, role: "MECHANIC" };
  return null;
}

export async function requireVehicleAccess(vehicleId: string, userId: string): Promise<VehicleAccess> {
  const access = await getVehicleAccess(vehicleId, userId);
  if (!access) notFound();
  return access;
}

export async function requireVehicleOwner(vehicleId: string, userId: string): Promise<VehicleAccess> {
  const access = await getVehicleAccess(vehicleId, userId);
  if (!access || access.role !== "OWNER") notFound();
  return access;
}

/**
 * Owners receive all itemized costs. Mechanics receive descriptions for all
 * work, but line items and prices only for records they personally authored.
 */
export async function listVisibleServiceRecords(vehicleId: string, userId: string) {
  const access = await requireVehicleAccess(vehicleId, userId);
  return prisma.serviceRecord.findMany({
    where: { vehicleId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, title: true, complaint: true, workPerformed: true, status: true,
      receivedAt: true, completedAt: true, odometerKm: true, createdAt: true, authorId: true,
      lines: {
        where: serviceLineAuthorWhere(access.role, userId),
        select: { id: true, type: true, name: true, description: true, quantity: true, unit: true, unitPrice: true, totalPrice: true }
      }
    }
  });
}

/** Fuel entries, fuel prices and vehicle-wide cost summaries are owner-only. */
export async function listFuelEntriesForOwner(vehicleId: string, userId: string) {
  await requireVehicleOwner(vehicleId, userId);
  return prisma.fuelEntry.findMany({ where: { vehicleId }, orderBy: { occurredAt: "desc" } });
}
