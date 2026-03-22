'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getOperationalUnavailability,
  createOperationalUnavailability,
  deleteOperationalUnavailability,
  getAdminDrivers,
  getAdminVehicles,
} from '@/lib/api';
import {
  PageShell,
  PageHeader,
  Card,
  CardTitle,
  CardContent,
  CardHeaderRow,
  Field,
  Input,
  Select,
  Button,
  LoadingState,
  EmptyState,
  tableHeadRowClass,
  tableThClass,
  tableTdClass,
  tableRowHoverClass,
  Hint,
  Modal,
  Callout,
} from '@/components/ui';

function addDaysIso(base: string, days: number) {
  const d = new Date(base + 'T12:00:00');
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function OperationsPage() {
  const queryClient = useQueryClient();
  const [blockOpen, setBlockOpen] = useState(false);
  const [successNote, setSuccessNote] = useState<string | null>(null);
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [from, setFrom] = useState(() => addDaysIso(new Date().toISOString().slice(0, 10), -7));
  const [to, setTo] = useState(() => addDaysIso(new Date().toISOString().slice(0, 10), 30));

  const [target, setTarget] = useState<'driver' | 'vehicle'>('driver');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [reason, setReason] = useState('');

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: getAdminDrivers,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['admin-vehicles'],
    queryFn: getAdminVehicles,
  });

  const { data: blocks = [], isLoading } = useQuery({
    queryKey: ['operational-unavailability', from, to],
    queryFn: () => getOperationalUnavailability({ from, to }),
  });

  const createMut = useMutation({
    mutationFn: createOperationalUnavailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['operational-unavailability'] });
      setBlockOpen(false);
      setCreateFormError(null);
      setSuccessNote('Müsaitlik kaydı eklendi.');
      setStartAt('');
      setEndAt('');
      setReason('');
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setCreateFormError(typeof msg === 'string' ? msg : 'Kayıt eklenemedi.');
    },
  });

  const delMut = useMutation({
    mutationFn: deleteOperationalUnavailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['operational-unavailability'] });
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      alert(typeof msg === 'string' ? msg : 'Silinemedi.');
    },
  });

  const sortedBlocks = useMemo(
    () => [...blocks].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()),
    [blocks]
  );

  return (
    <PageShell>
      <PageHeader
        title="Operasyon — müsaitlik"
        description="Şoför veya araç için izin, bakım vb. zaman aralıkları. Bu bloklarla çakışan yeni sefer veya atama oluşturulamaz; mevcut sefer güncellemelerinde de kontrol edilir."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setSuccessNote(null);
              setBlockOpen(true);
              setCreateFormError(null);
            }}
          >
            Yeni müsaitlik kaydı
          </Button>
        }
      />

      {successNote ? (
        <Callout variant="success" className="mb-6">
          {successNote}
        </Callout>
      ) : null}

      <Modal
        open={blockOpen}
        onClose={() => {
          setBlockOpen(false);
          setCreateFormError(null);
        }}
        title="Yeni blok ekle"
        wide
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-6 text-sm text-gray-700">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="target"
                checked={target === 'driver'}
                onChange={() => setTarget('driver')}
                className="h-4 w-4 border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              Şoför
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="target"
                checked={target === 'vehicle'}
                onChange={() => setTarget('vehicle')}
                className="h-4 w-4 border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              Araç
            </label>
          </div>

          {target === 'driver' ? (
            <Field label="Şoför">
              <Select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
                <option value="">Seçin</option>
                {drivers.map((d: { id: string; name: string }) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Araç">
              <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                <option value="">Seçin</option>
                {vehicles.map((v: { id: string; plateNumber: string }) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Başlangıç">
              <Input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </Field>
            <Field label="Bitiş">
              <Input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
            </Field>
          </div>

          <Field label="Not (isteğe bağlı)">
            <Input
              type="text"
              maxLength={500}
              placeholder="Örn. Yıllık izin, servis"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>

          {createFormError ? (
            <Callout variant="error" className="mb-2">
              {createFormError}
            </Callout>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={
                createMut.isPending ||
                !startAt ||
                !endAt ||
                (target === 'driver' ? !driverId : !vehicleId)
              }
              size="lg"
              onClick={() => {
                setCreateFormError(null);
                const startIso = new Date(startAt).toISOString();
                const endIso = new Date(endAt).toISOString();
                createMut.mutate({
                  ...(target === 'driver' ? { driverId } : { vehicleId }),
                  startAt: startIso,
                  endAt: endIso,
                  reason: reason.trim() || undefined,
                });
              }}
            >
              {createMut.isPending ? 'Kaydediliyor…' : 'Bloku kaydet'}
            </Button>
            <Button type="button" variant="secondary" size="lg" onClick={() => setBlockOpen(false)}>
              İptal
            </Button>
          </div>
        </div>
      </Modal>

      <Card className="mb-10">
        <CardContent>
          <CardTitle className="mb-4">Liste aralığı</CardTitle>
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Başlangıç">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="Bitiş">
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          <Hint className="mt-3 text-gray-500">Aralıkla kesişen tüm kayıtlar listelenir (en fazla 500).</Hint>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeaderRow title="Kayıtlı bloklar" aside={`${sortedBlocks.length} kayıt`} />
        {isLoading ? (
          <div className="p-6">
            <LoadingState />
          </div>
        ) : sortedBlocks.length === 0 ? (
          <div className="p-6">
            <EmptyState>Bu aralıkta kayıt yok.</EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className={tableHeadRowClass}>
                  <th className={tableThClass}>Kaynak</th>
                  <th className={tableThClass}>Başlangıç</th>
                  <th className={tableThClass}>Bitiş</th>
                  <th className={tableThClass}>Not</th>
                  <th className={`${tableThClass} w-24`}>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {sortedBlocks.map((row) => (
                  <tr key={row.id} className={tableRowHoverClass}>
                    <td className={tableTdClass}>
                      {row.driver ? (
                        <span className="font-medium text-gray-900">Şoför: {row.driver.name}</span>
                      ) : row.vehicle ? (
                        <span className="font-medium text-gray-900">Araç: {row.vehicle.plateNumber}</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className={`${tableTdClass} whitespace-nowrap`}>
                      {new Date(row.startAt).toLocaleString('tr-TR')}
                    </td>
                    <td className={`${tableTdClass} whitespace-nowrap`}>
                      {new Date(row.endAt).toLocaleString('tr-TR')}
                    </td>
                    <td className={`${tableTdClass} max-w-xs truncate text-gray-600`} title={row.reason ?? ''}>
                      {row.reason ?? '—'}
                    </td>
                    <td className={tableTdClass}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="px-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={delMut.isPending}
                        onClick={() => {
                          if (confirm('Bu müsaitlik kaydını silmek istiyor musunuz?')) {
                            delMut.mutate(row.id);
                          }
                        }}
                      >
                        Sil
                      </Button>
                    </td>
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
