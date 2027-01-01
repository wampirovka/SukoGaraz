export type VehicleRole = "OWNER" | "MECHANIC";

/** Owners can manage every service record; mechanics can manage only their own. */
export function canManageServiceRecord(role: VehicleRole, userId: string, authorId: string): boolean {
  return role === "OWNER" || authorId === userId;
}

/** Reminder schedules belong to the vehicle owner. Mechanics may only view them. */
export function canManageReminder(role: VehicleRole): boolean {
  return role === "OWNER";
}

/** A mechanic may delete only documents they uploaded; owners may delete all vehicle documents. */
export function canDeleteDocument(role: VehicleRole, userId: string, uploadedById: string): boolean {
  return role === "OWNER" || uploadedById === userId;
}

/** Fuel, expense and vehicle-wide cost information is owner-only. */
export function canViewVehicleCosts(role: VehicleRole): boolean {
  return role === "OWNER";
}

/** Prisma relation filter keeps other mechanics' itemized prices out of the query result. */
export function serviceLineAuthorWhere(role: VehicleRole, userId: string): { serviceRecord?: { authorId: string } } {
  return role === "OWNER" ? {} : { serviceRecord: { authorId: userId } };
}

/** Rejects legacy, missing and stale JWT session versions. */
export function hasCurrentSessionVersion(tokenVersion: unknown, currentVersion: number): boolean {
  return typeof tokenVersion === "number" && Number.isInteger(tokenVersion) && tokenVersion === currentVersion;
}
