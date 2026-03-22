'use client';

import { useQuery } from '@tanstack/react-query';
import { getAdminReservations } from '@/lib/api';
import {
  PageShell,
  PageHeader,
  Card,
  LoadingState,
  EmptyState,
  tableHeadRowClass,
  tableThClass,
  tableTdClass,
} from '@/components/ui';

export default function ReservationsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-reservations'],
    queryFn: getAdminReservations,
  });

  return (
    <PageShell>
      <PageHeader title="Rezervasyonlar" description="Canlı rezervasyon listesi." />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingState />
          </div>
        ) : (data ?? []).length === 0 ? (
          <div className="p-6">
            <EmptyState>Rezervasyon bulunmuyor.</EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className={tableHeadRowClass}>
                  <th className={tableThClass}>Yolcu</th>
                  <th className={tableThClass}>Sefer</th>
                  <th className={tableThClass}>Koltuk</th>
                  <th className={tableThClass}>Durak</th>
                  <th className={tableThClass}>Durum</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((r: any) => (
                  <tr key={r.id} className="hover:bg-gray-50/80">
                    <td className={tableTdClass}>{r.passenger?.name}</td>
                    <td className={tableTdClass}>
                      {r.trip?.route?.startCity} → {r.trip?.route?.endCity}
                    </td>
                    <td className={tableTdClass}>{r.seatNumber}</td>
                    <td className={tableTdClass}>{r.pickupPoint?.name}</td>
                    <td className={tableTdClass}>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageShell>
  );
}
