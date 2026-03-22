import type { DriverPickupPoint, DriverReservation } from '../types/driver-dashboard';

export type StopTimelineRole = 'completed' | 'active' | 'upcoming';

export type StopTimelineItem = {
  stop: DriverPickupPoint;
  role: StopTimelineRole;
  pendingPickup: number;
  boardedOrResolved: number;
};

/**
 * Durak sırası ve sıradaki rezervasyona göre zaman çizelgesi rolleri.
 */
export function buildStopTimeline(
  stops: DriverPickupPoint[],
  reservations: DriverReservation[],
  nextReservation: DriverReservation | null,
  tripStatus: string
): StopTimelineItem[] {
  const sorted = [...stops].sort((a, b) => a.order - b.order);
  let nextIdx = -1;

  if (nextReservation) {
    nextIdx = sorted.findIndex((s) => s.id === nextReservation.pickupPoint.id);
  }

  if (nextIdx < 0 && tripStatus === 'IN_PROGRESS') {
    nextIdx = sorted.findIndex((s) =>
      reservations.some((r) => r.pickupPoint.id === s.id && r.status === 'PENDING')
    );
  }

  if (nextIdx < 0 && tripStatus === 'SCHEDULED') {
    nextIdx = sorted.findIndex((s) =>
      reservations.some((r) => r.pickupPoint.id === s.id && r.status === 'PENDING')
    );
    if (nextIdx < 0 && sorted.length > 0) nextIdx = 0;
  }

  /** Tüm binişler bitti — varış odağı */
  if (nextIdx < 0 && tripStatus === 'IN_PROGRESS' && sorted.length > 0) {
    nextIdx = sorted.length - 1;
  }

  return sorted.map((stop, i) => {
    let role: StopTimelineRole = 'upcoming';
    if (nextIdx >= 0) {
      if (i < nextIdx) role = 'completed';
      else if (i === nextIdx) role = 'active';
    }

    const atStop = reservations.filter((r) => r.pickupPoint.id === stop.id);
    const pendingPickup = atStop.filter((r) => r.status === 'PENDING').length;
    const boardedOrResolved = atStop.filter((r) => r.status !== 'PENDING').length;

    return { stop, role, pendingPickup, boardedOrResolved };
  });
}
