import { prisma } from './prisma';

/** Atama veya kalkış saatinde değişiklik olduğunda tam anlık görüntü kaydı */
export async function logTripAssignmentAudit(params: {
  tripId: string;
  actorLabel: string;
  previousDriverId: string;
  newDriverId: string;
  previousVehicleId: string;
  newVehicleId: string;
  previousDepartureTime: Date;
  newDepartureTime: Date;
  note?: string | null;
}): Promise<void> {
  const same =
    params.previousDriverId === params.newDriverId &&
    params.previousVehicleId === params.newVehicleId &&
    params.previousDepartureTime.getTime() === params.newDepartureTime.getTime();
  if (same) return;

  await prisma.tripAssignmentAudit.create({
    data: {
      tripId: params.tripId,
      actorLabel: params.actorLabel.slice(0, 200),
      previousDriverId: params.previousDriverId,
      newDriverId: params.newDriverId,
      previousVehicleId: params.previousVehicleId,
      newVehicleId: params.newVehicleId,
      previousDepartureTime: params.previousDepartureTime,
      newDepartureTime: params.newDepartureTime,
      note: params.note?.slice(0, 500) ?? null,
    },
  });
}
