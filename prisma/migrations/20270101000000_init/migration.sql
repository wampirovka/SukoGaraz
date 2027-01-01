CREATE TYPE "VehicleRole" AS ENUM ('OWNER', 'MECHANIC');
CREATE TYPE "FuelType" AS ENUM ('PETROL', 'DIESEL', 'LPG', 'CNG', 'ELECTRIC', 'HYBRID', 'OTHER');
CREATE TYPE "EnergyUnit" AS ENUM ('LITER', 'KWH', 'KG', 'M3');
CREATE TYPE "ServiceStatus" AS ENUM ('NEW', 'DIAGNOSIS', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE "ServiceLineType" AS ENUM ('PART', 'MATERIAL', 'LABOR', 'OTHER');
CREATE TYPE "DefectStatus" AS ENUM ('NEW', 'DIAGNOSED', 'WAITING', 'IN_PROGRESS', 'RESOLVED');
CREATE TYPE "DefectSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "ReminderKind" AS ENUM ('MOT', 'EMISSIONS', 'INSURANCE', 'HIGHWAY_VIGNETTE', 'OIL', 'TIMING_BELT', 'BRAKE_FLUID', 'TIRES', 'BATTERY', 'AIR_CONDITIONING', 'CUSTOM');
CREATE TYPE "DocumentKind" AS ENUM ('INVOICE', 'RECEIPT', 'MOT_REPORT', 'SERVICE', 'INSURANCE', 'VEHICLE_DOCUMENT', 'PHOTO', 'OTHER');
CREATE TYPE "NotificationKind" AS ENUM ('IN_APP', 'EMAIL');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "emailVerified" TIMESTAMP(3),
  "image" TEXT,
  "passwordHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Account" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "type" TEXT NOT NULL,
  "provider" TEXT NOT NULL, "providerAccountId" TEXT NOT NULL,
  "refresh_token" TEXT, "access_token" TEXT, "expires_at" INTEGER,
  "token_type" TEXT, "scope" TEXT, "id_token" TEXT, "session_state" TEXT,
  CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL,
  "expires" TIMESTAMP(3) NOT NULL, CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "VerificationToken" (
  "identifier" TEXT NOT NULL, "token" TEXT NOT NULL, "expires" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Vehicle" (
  "id" TEXT NOT NULL, "ownerId" TEXT NOT NULL, "make" TEXT NOT NULL, "model" TEXT NOT NULL,
  "generation" TEXT, "year" INTEGER, "vin" TEXT, "registrationNumber" TEXT, "bodyType" TEXT,
  "engine" TEXT, "engineCapacityCc" INTEGER, "powerKw" INTEGER, "fuelType" "FuelType" NOT NULL DEFAULT 'OTHER',
  "transmission" TEXT, "drivetrain" TEXT, "acquiredAt" TIMESTAMP(3), "initialOdometerKm" INTEGER,
  "currentOdometerKm" INTEGER, "color" TEXT, "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "VehicleMember" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "userId" TEXT NOT NULL,
  "role" "VehicleRole" NOT NULL DEFAULT 'MECHANIC', "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acceptedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VehicleMember_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "FuelEntry" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "occurredAt" TIMESTAMP(3) NOT NULL,
  "odometerKm" INTEGER NOT NULL, "fuelType" "FuelType" NOT NULL, "quantity" DECIMAL(12,3) NOT NULL,
  "unit" "EnergyUnit" NOT NULL, "unitPrice" DECIMAL(12,4), "totalPrice" DECIMAL(12,2),
  "isFull" BOOLEAN NOT NULL DEFAULT false, "station" TEXT, "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FuelEntry_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ServiceRecord" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "authorId" TEXT NOT NULL,
  "title" TEXT NOT NULL, "complaint" TEXT, "workPerformed" TEXT,
  "status" "ServiceStatus" NOT NULL DEFAULT 'NEW', "receivedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3), "odometerKm" INTEGER, "warrantyUntil" TIMESTAMP(3),
  "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "ServiceRecord_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ServiceLine" (
  "id" TEXT NOT NULL, "serviceRecordId" TEXT NOT NULL, "type" "ServiceLineType" NOT NULL,
  "name" TEXT NOT NULL, "description" TEXT, "quantity" DECIMAL(12,3) NOT NULL DEFAULT 1,
  "unit" TEXT, "unitPrice" DECIMAL(12,2) NOT NULL, "totalPrice" DECIMAL(12,2) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceLine_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Defect" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "serviceId" TEXT, "title" TEXT NOT NULL,
  "description" TEXT, "category" TEXT, "severity" "DefectSeverity" NOT NULL DEFAULT 'MEDIUM',
  "status" "DefectStatus" NOT NULL DEFAULT 'NEW', "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "odometerKm" INTEGER, "resolvedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Defect_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Reminder" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "createdById" TEXT NOT NULL,
  "kind" "ReminderKind" NOT NULL DEFAULT 'CUSTOM', "title" TEXT NOT NULL, "description" TEXT,
  "dueAt" TIMESTAMP(3), "dueOdometerKm" INTEGER, "repeatDays" INTEGER, "repeatKm" INTEGER,
  "isCompleted" BOOLEAN NOT NULL DEFAULT false, "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Reminder_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Document" (
  "id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "uploadedById" TEXT NOT NULL,
  "serviceRecordId" TEXT, "kind" "DocumentKind" NOT NULL DEFAULT 'OTHER',
  "fileName" TEXT NOT NULL, "storageKey" TEXT NOT NULL, "mimeType" TEXT NOT NULL,
  "sizeBytes" BIGINT NOT NULL, "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Notification" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "kind" "NotificationKind" NOT NULL,
  "title" TEXT NOT NULL, "body" TEXT NOT NULL, "readAt" TIMESTAMP(3), "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL, "userId" TEXT, "vehicleId" TEXT, "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL, "entityId" TEXT NOT NULL, "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");
CREATE INDEX "Account_userId_idx" ON "Account"("userId");
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");
CREATE INDEX "Vehicle_ownerId_idx" ON "Vehicle"("ownerId");
CREATE INDEX "Vehicle_registrationNumber_idx" ON "Vehicle"("registrationNumber");
CREATE INDEX "Vehicle_vin_idx" ON "Vehicle"("vin");
CREATE UNIQUE INDEX "VehicleMember_vehicleId_userId_key" ON "VehicleMember"("vehicleId", "userId");
CREATE INDEX "VehicleMember_userId_role_idx" ON "VehicleMember"("userId", "role");
CREATE INDEX "FuelEntry_vehicleId_occurredAt_idx" ON "FuelEntry"("vehicleId", "occurredAt");
CREATE INDEX "FuelEntry_vehicleId_odometerKm_idx" ON "FuelEntry"("vehicleId", "odometerKm");
CREATE INDEX "ServiceRecord_vehicleId_createdAt_idx" ON "ServiceRecord"("vehicleId", "createdAt");
CREATE INDEX "ServiceRecord_authorId_createdAt_idx" ON "ServiceRecord"("authorId", "createdAt");
CREATE INDEX "ServiceRecord_vehicleId_status_idx" ON "ServiceRecord"("vehicleId", "status");
CREATE INDEX "ServiceLine_serviceRecordId_type_idx" ON "ServiceLine"("serviceRecordId", "type");
CREATE INDEX "Defect_vehicleId_status_idx" ON "Defect"("vehicleId", "status");
CREATE INDEX "Defect_serviceId_idx" ON "Defect"("serviceId");
CREATE INDEX "Reminder_vehicleId_dueAt_idx" ON "Reminder"("vehicleId", "dueAt");
CREATE INDEX "Reminder_vehicleId_dueOdometerKm_idx" ON "Reminder"("vehicleId", "dueOdometerKm");
CREATE UNIQUE INDEX "Document_storageKey_key" ON "Document"("storageKey");
CREATE INDEX "Document_vehicleId_createdAt_idx" ON "Document"("vehicleId", "createdAt");
CREATE INDEX "Document_serviceRecordId_idx" ON "Document"("serviceRecordId");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
CREATE INDEX "AuditLog_vehicleId_createdAt_idx" ON "AuditLog"("vehicleId", "createdAt");
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VehicleMember" ADD CONSTRAINT "VehicleMember_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VehicleMember" ADD CONSTRAINT "VehicleMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FuelEntry" ADD CONSTRAINT "FuelEntry_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ServiceRecord" ADD CONSTRAINT "ServiceRecord_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ServiceRecord" ADD CONSTRAINT "ServiceRecord_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ServiceLine" ADD CONSTRAINT "ServiceLine_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Defect" ADD CONSTRAINT "Defect_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Defect" ADD CONSTRAINT "Defect_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
