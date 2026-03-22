import { TripStatus } from '@prisma/client';
import { prisma } from './prisma';

const ACTIVE_TRIP_STATUSES: TripStatus[] = [TripStatus.SCHEDULED, TripStatus.IN_PROGRESS];

export function tripWindowEnd(departure: Date, estimatedMinutes: number): Date {
  return new Date(departure.getTime() + estimatedMinutes * 60_000);
}

export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export type ValidationFailure = { ok: false; message: string; code: string };
export type ValidationOk = { ok: true };

/**
 * Şoför ve araç için: zaman penceresi içinde başka sefer veya müsaitlik bloku var mı?
 */
export async function validateTripResources(params: {
  departureTime: Date;
  estimatedMinutes: number;
  driverId: string;
  vehicleId: string;
  excludeTripId?: string;
}): Promise<ValidationOk | ValidationFailure> {
  const start = params.departureTime;
  const end = tripWindowEnd(start, params.estimatedMinutes);

  const [driverBlocks, vehicleBlocks] = await Promise.all([
    prisma.operationalUnavailability.findMany({
      where: {
        driverId: params.driverId,
        startAt: { lt: end },
        endAt: { gt: start },
      },
    }),
    prisma.operationalUnavailability.findMany({
      where: {
        vehicleId: params.vehicleId,
        startAt: { lt: end },
        endAt: { gt: start },
      },
    }),
  ]);

  if (driverBlocks.length > 0) {
    const r = driverBlocks[0]!.reason ?? 'Müsait değil';
    return {
      ok: false,
      code: 'DRIVER_UNAVAILABLE',
      message: `Şoför bu saatlerde müsait değil (${r}).`,
    };
  }

  if (vehicleBlocks.length > 0) {
    const r = vehicleBlocks[0]!.reason ?? 'Müsait değil';
    return {
      ok: false,
      code: 'VEHICLE_UNAVAILABLE',
      message: `Araç bu saatlerde müsait değil (${r}).`,
    };
  }

  const otherTrips = await prisma.trip.findMany({
    where: {
      status: { in: ACTIVE_TRIP_STATUSES },
      ...(params.excludeTripId ? { id: { not: params.excludeTripId } } : {}),
      OR: [{ driverId: params.driverId }, { vehicleId: params.vehicleId }],
    },
    include: { route: { select: { estimatedMinutes: true, startCity: true, endCity: true } } },
  });

  for (const t of otherTrips) {
    const tStart = t.departureTime;
    const tEnd = tripWindowEnd(t.departureTime, t.route.estimatedMinutes);
    if (!rangesOverlap(start, end, tStart, tEnd)) continue;

    if (t.driverId === params.driverId) {
      return {
        ok: false,
        code: 'DRIVER_CONFLICT',
        message: `Şoför bu aralıkta başka bir seferde atanmış: ${t.route.startCity} → ${t.route.endCity} (${tStart.toISOString()}).`,
      };
    }
    if (t.vehicleId === params.vehicleId) {
      return {
        ok: false,
        code: 'VEHICLE_CONFLICT',
        message: `Araç bu aralıkta başka bir seferde kullanılıyor: ${t.route.startCity} → ${t.route.endCity} (${tStart.toISOString()}).`,
      };
    }
  }

  return { ok: true };
}
