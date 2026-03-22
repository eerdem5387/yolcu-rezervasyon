'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { MdDirectionsBus, MdWarningAmber } from 'react-icons/md';
import { io, Socket } from 'socket.io-client';
import { DriverLocation } from '@yolcu/types';
import { PageShell, PageHeader, Card, CardTitle, Button } from '@/components/ui';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function FleetMonitorPage() {
  const [, setLocations] = useState<Record<string, DriverLocation>>({});
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const socket = io(API_URL, { auth: { token } });
    socketRef.current = socket;

    socket.emit('admin:join_fleet');

    socket.on('fleet:location_update', (data: DriverLocation) => {
      setLocations((prev) => ({ ...prev, [data.driverId]: data }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <PageShell className="flex h-full min-h-0 flex-col gap-8">
      <PageHeader
        title="Canlı araç takibi"
        description="Tüm araçların anlık konumu ve durum akışı."
        actions={
          <Button type="button" size="md">
            Yeni sevk
          </Button>
        }
      />

      <div className="flex min-h-0 flex-1 gap-6">
        <Card className="relative flex min-h-[320px] flex-1 flex-col overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 p-6">
          <div className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_20%,#94a3b8,transparent_35%),radial-gradient(circle_at_70%_60%,#64748b,transparent_40%)]" />
          <div className="relative z-10 flex justify-between">
            <div className="flex flex-col gap-2">
              <Button type="button" variant="icon" size="icon" aria-label="Yakınlaştır">
                +
              </Button>
              <Button type="button" variant="icon" size="icon" aria-label="Uzaklaştır">
                −
              </Button>
            </div>
            <Button type="button" size="md">
              Trafik katmanı
            </Button>
          </div>
          <div className="relative z-10 flex h-[70%] items-center justify-around text-slate-500">
            <MdDirectionsBus className="h-14 w-14 opacity-80" aria-hidden />
            <MdDirectionsBus className="h-14 w-14 opacity-60" aria-hidden />
            <MdWarningAmber className="h-12 w-12 text-amber-500" aria-hidden />
          </div>
          <div className="relative z-10 mt-auto flex w-fit flex-wrap items-center gap-4 rounded-xl bg-white/90 px-4 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold">
              <span className="h-3 w-3 rounded-full bg-green-500" /> Zamanında (38)
            </span>
            <span className="flex items-center gap-2 text-xs font-semibold">
              <span className="h-3 w-3 rounded-full bg-red-500" /> Geciken (4)
            </span>
          </div>
        </Card>

        <Card className="flex w-80 shrink-0 flex-col overflow-hidden">
          <div className="border-b border-gray-100 px-5 py-4">
            <CardTitle>Canlı akış</CardTitle>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {[
              ['GECİKME', 'Şoför Ahmet, A durağına 10 dk gecikiyor.', 'Şimdi', 'border-red-500'],
              ['TAMAMLANDI', '402 seferi merkez durakta tamamlandı.', '5 dk önce', 'border-green-500'],
              ['ATAMA', 'Sarah L. 108 no’lu hatta atandı.', '12 dk önce', 'border-brand-600'],
              ['SİSTEM', '12 no’lu araç bakım bölgesine girdi.', '20 dk önce', 'border-slate-500'],
            ].map(([tag, text, time, border]) => (
              <div key={tag} className={`rounded-xl border-l-4 bg-gray-50 p-4 ${border}`}>
                <div className="mb-1 flex justify-between">
                  <span className="text-[11px] font-bold">{tag}</span>
                  <span className="text-[11px] text-gray-500">{time}</span>
                </div>
                <p className="text-sm text-gray-700">{text}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 p-4 text-center">
            <Button type="button" variant="ghost" size="sm" className="px-0">
              Tüm etkinlikleri gör
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Haftalık planlayıcı</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm">
              23–29 Ekim
            </Button>
            <Button type="button" size="sm">
              Otomatik ata
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-8 gap-2 text-xs">
          <div className="font-semibold text-gray-500">Müsait şoförler</div>
          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => (
            <div key={d} className="text-center font-semibold text-gray-500">
              {d}
            </div>
          ))}
          {['Ahmet K.', 'Sarah L.', 'Marco R.'].map((driver, row) => (
            <Fragment key={driver}>
              <div className="rounded-lg bg-gray-100 p-2 font-semibold">{driver}</div>
              {[0, 1, 2, 3, 4, 5, 6].map((col) => (
                <div
                  key={`${driver}-${col}`}
                  className="flex h-9 items-center justify-center rounded-lg border border-dashed border-gray-200"
                >
                  {row === 0 && col === 0 ? (
                    <span className="rounded bg-brand-600 px-1 py-0.5 text-[10px] text-white">104</span>
                  ) : null}
                  {row === 1 && col === 2 ? (
                    <span className="rounded bg-green-600 px-1 py-0.5 text-[10px] text-white">402</span>
                  ) : null}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </Card>
    </PageShell>
  );
}
