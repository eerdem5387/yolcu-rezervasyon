/**
 * Türkiye (UTC+3, DST yok) — gün aralığı ve sefer slotları.
 */

const TR_OFFSET = '+03:00';

export function istanbulSlot(dateStr: string, timeHHmm: string): Date {
  const [h, m] = timeHHmm.split(':').map(Number);
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return new Date(`${dateStr}T${hh}:${mm}:00.000${TR_OFFSET}`);
}

export function istanbulDayBounds(dateStr: string): { start: Date; end: Date } {
  return {
    start: new Date(`${dateStr}T00:00:00.000${TR_OFFSET}`),
    end: new Date(`${dateStr}T23:59:59.999${TR_OFFSET}`),
  };
}

export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

/** startTime → endTime (dahil) aralığında interval dakikada bir Date listesi */
export function enumerateSlots(
  dateStr: string,
  startTime: string,
  endTime: string,
  intervalMinutes: number
): Date[] {
  const slots: Date[] = [];
  let current = istanbulSlot(dateStr, startTime);
  const end = istanbulSlot(dateStr, endTime);
  while (current.getTime() <= end.getTime()) {
    slots.push(new Date(current));
    current = addMinutes(current, intervalMinutes);
  }
  return slots;
}
