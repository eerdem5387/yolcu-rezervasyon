-- CreateTable
CREATE TABLE "operational_unavailabilities" (
    "id" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "driverId" TEXT,
    "vehicleId" TEXT,

    CONSTRAINT "operational_unavailabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trip_assignment_audits" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "actorLabel" TEXT NOT NULL DEFAULT 'admin-panel',
    "previousDriverId" TEXT,
    "newDriverId" TEXT,
    "previousVehicleId" TEXT,
    "newVehicleId" TEXT,
    "previousDepartureTime" TIMESTAMP(3),
    "newDepartureTime" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_assignment_audits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "operational_unavailabilities_driverId_idx" ON "operational_unavailabilities"("driverId");

-- CreateIndex
CREATE INDEX "operational_unavailabilities_vehicleId_idx" ON "operational_unavailabilities"("vehicleId");

-- CreateIndex
CREATE INDEX "operational_unavailabilities_startAt_endAt_idx" ON "operational_unavailabilities"("startAt", "endAt");

-- CreateIndex
CREATE INDEX "trip_assignment_audits_tripId_createdAt_idx" ON "trip_assignment_audits"("tripId", "createdAt");

-- AddForeignKey
ALTER TABLE "operational_unavailabilities" ADD CONSTRAINT "operational_unavailabilities_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_unavailabilities" ADD CONSTRAINT "operational_unavailabilities_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_assignment_audits" ADD CONSTRAINT "trip_assignment_audits_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;
