CREATE TYPE "VehicleExpenseCategory" AS ENUM ('INSURANCE', 'MOT', 'EMISSIONS', 'TIRES', 'WASH', 'HIGHWAY_VIGNETTE', 'PARKING', 'TOLL', 'CLEANING', 'OTHER');

CREATE TABLE "VehicleExpense" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "category" "VehicleExpenseCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VehicleExpense_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VehicleExpense_vehicleId_occurredAt_idx" ON "VehicleExpense"("vehicleId", "occurredAt");
CREATE INDEX "VehicleExpense_authorId_createdAt_idx" ON "VehicleExpense"("authorId", "createdAt");

ALTER TABLE "VehicleExpense" ADD CONSTRAINT "VehicleExpense_vehicleId_fkey"
FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VehicleExpense" ADD CONSTRAINT "VehicleExpense_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
