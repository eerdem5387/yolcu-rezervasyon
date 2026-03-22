'use client';

import { useMemo, useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAdminScheduler,
  getAdminRoutes,
  getAdminDrivers,
  getAdminVehicles,
  bulkCreateAdminTrips,
  createAdminTrip,
  patchAdminTrip,
  deleteAdminTrip,
  getTripAssignmentAudit,
} from '@/lib/api';
import {
  PageShell,
  PageHeader,
  Card,
  CardHeaderRow,
  Toolbar,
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
  Modal,
} from '@/components/ui';

function todayInputValue() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

type DriverOpt = { id: string; name: string };
type VehicleOpt = { id: string; plateNumber: string };

type TripRow = {
  id: string;
  departureTime: string;
  price: number;
  status: string;
  route: { id: string; startCity: string; endCity: string };
  driver: { id: string; name: string };
  vehicle: { id: string; plateNumber: string; totalSeats: number };
  occupancy: string;
  _count?: { reservations: number };
};

function AssignmentAuditModal({
  tripId,
  routeLabel,
  onClose,
}: {
  tripId: string | null;
  routeLabel: string;
  onClose: () => void;
}) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['trip-assignment-audit', tripId],
    queryFn: () => getTripAssignmentAudit(tripId!),
    enabled: !!tripId,
  });

  if (!tripId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Atama geçmişi</h3>
            <p className="mt-0.5 text-sm text-gray-500">{routeLabel}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" className="px-2 text-gray-500" onClick={onClose} aria-label="Kapat">
            ×
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 text-sm">
          {isLoading ? (
            <LoadingState />
          ) : data.length === 0 ? (
            <EmptyState>Kayıt yok.</EmptyState>
          ) : (
            <ul className="space-y-4">
              {data.map((row) => (
                <li
                  key={row.id}
                  className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                    <span className="font-semibold text-brand-700">{row.actorLabel}</span>
                    <span>{new Date(row.createdAt).toLocaleString('tr-TR')}</span>
                  </div>
                  {row.note ? <p className="text-gray-700 font-medium">{row.note}</p> : null}
                  <div className="text-gray-700 space-y-0.5 text-xs sm:text-sm">
                    <p>
                      <span className="text-gray-500">Şoför:</span>{' '}
                      {row.labels.previousDriverName ?? '—'} → {row.labels.newDriverName ?? '—'}
                    </p>
                    <p>
                      <span className="text-gray-500">Araç:</span>{' '}
                      {row.labels.previousVehiclePlate ?? '—'} → {row.labels.newVehiclePlate ?? '—'}
                    </p>
                    <p>
                      <span className="text-gray-500">Kalkış:</span>{' '}
                      {row.previousDepartureTime
                        ? new Date(row.previousDepartureTime).toLocaleString('tr-TR')
                        : '—'}{' '}
                      →{' '}
                      {row.newDepartureTime
                        ? new Date(row.newDepartureTime).toLocaleString('tr-TR')
                        : '—'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function TripAssignmentRow({
  trip,
  drivers,
  vehicles,
  actorLabel,
  onUpdated,
  onShowAudit,
}: {
  trip: TripRow;
  drivers: DriverOpt[];
  vehicles: VehicleOpt[];
  actorLabel: string;
  onUpdated: () => void;
  onShowAudit: () => void;
}) {
  const [driverId, setDriverId] = useState(trip.driver.id);
  const [vehicleId, setVehicleId] = useState(trip.vehicle.id);
  const resCount =
    typeof trip._count?.reservations === 'number'
      ? trip._count.reservations
      : Number.parseInt(trip.occupancy.split('/')[0] || '0', 10) || 0;
  const dirty = driverId !== trip.driver.id || vehicleId !== trip.vehicle.id;

  const patchMut = useMutation({
    mutationFn: () =>
      patchAdminTrip(trip.id, {
        driverId,
        vehicleId,
        ...(actorLabel.trim() ? { actorLabel: actorLabel.trim() } : {}),
      }),
    onSuccess: () => {
      onUpdated();
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      alert(typeof msg === 'string' ? msg : 'Güncellenemedi.');
    },
  });

  const delMut = useMutation({
    mutationFn: () => deleteAdminTrip(trip.id),
    onSuccess: () => onUpdated(),
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      alert(typeof msg === 'string' ? msg : 'Silinemedi.');
    },
  });

  return (
    <tr className={`${tableRowHoverClass} align-middle`}>
      <td className={`${tableTdClass} font-mono text-gray-900 whitespace-nowrap`}>
        {new Date(trip.departureTime).toLocaleString('tr-TR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </td>
      <td className={tableTdClass}>
        {trip.route.startCity} → {trip.route.endCity}
      </td>
      <td className={tableTdClass}>
        <Select
          className="max-w-[200px] py-1.5 text-sm"
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
        >
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </td>
      <td className={tableTdClass}>
        <Select
          className="max-w-[140px] py-1.5 text-sm"
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
        >
          {vehicles.map((v: VehicleOpt) => (
            <option key={v.id} value={v.id}>
              {v.plateNumber}
            </option>
          ))}
        </Select>
      </td>
      <td className={`${tableTdClass} text-gray-600`}>{trip.occupancy}</td>
      <td className={`${tableTdClass} text-gray-500`}>{trip.status}</td>
      <td className={tableTdClass}>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!dirty || patchMut.isPending}
            onClick={() => patchMut.mutate()}
          >
            {patchMut.isPending ? '…' : 'Atamayı uygula'}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onShowAudit}>
            Geçmiş
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={resCount > 0 || trip.status === 'IN_PROGRESS' || delMut.isPending}
            title={
              resCount > 0
                ? 'Rezervasyon var'
                : trip.status === 'IN_PROGRESS'
                  ? 'Sefer devam ediyor'
                  : 'Boş seferi sil'
            }
            onClick={() => {
              if (confirm('Bu seferi silmek istediğinize emin misiniz?')) delMut.mutate();
            }}
          >
            Sil
          </Button>
        </div>
      </td>
    </tr>
  );
}

export default function SchedulerPage() {
  const queryClient = useQueryClient();
  const [filterDate, setFilterDate] = useState(todayInputValue);
  const [routeFilter, setRouteFilter] = useState<string>('');
  const [actorLabel, setActorLabel] = useState('');
  const [auditTripId, setAuditTripId] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState<null | 'bulk' | 'single'>(null);
  const [auditRouteLabel, setAuditRouteLabel] = useState('');

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['admin-scheduler'] });
  }, [queryClient]);

  const { data: routes = [] } = useQuery({
    queryKey: ['admin-routes'],
    queryFn: getAdminRoutes,
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: getAdminDrivers,
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ['admin-vehicles'],
    queryFn: getAdminVehicles,
  });
  const vehicles: VehicleOpt[] = vehiclesData ?? [];

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['admin-scheduler', filterDate, routeFilter],
    queryFn: () =>
      getAdminScheduler({
        date: filterDate,
        ...(routeFilter ? { routeId: routeFilter } : {}),
      }),
  });

  const driverOptions: DriverOpt[] = useMemo(
    () => drivers.map((d: { id: string; name: string }) => ({ id: d.id, name: d.name })),
    [drivers]
  );

  const [bulkRouteId, setBulkRouteId] = useState('');
  const [bulkDate, setBulkDate] = useState(todayInputValue);
  const [bulkStart, setBulkStart] = useState('06:30');
  const [bulkEnd, setBulkEnd] = useState('22:30');
  const [bulkInterval, setBulkInterval] = useState(30);
  const [bulkDriverId, setBulkDriverId] = useState('');
  const [bulkVehicleId, setBulkVehicleId] = useState('');
  const [bulkPrice, setBulkPrice] = useState(120);
  const [bulkSkip, setBulkSkip] = useState(true);

  const bulkMut = useMutation({
    mutationFn: bulkCreateAdminTrips,
    onSuccess: (res) => {
      const d = res?.data as
        | {
            createdCount?: number;
            skippedCount?: number;
            skippedConflictCount?: number;
            skippedConflicts?: { at: string; message: string }[];
          }
        | undefined;
      let msg = `Oluşturuldu: ${d?.createdCount ?? 0} sefer\nAtlanan (aynı saat): ${d?.skippedCount ?? 0}`;
      const sc = d?.skippedConflictCount ?? 0;
      if (sc > 0) {
        msg += `\nÇakışma / müsaitlik nedeni atlanan: ${sc}`;
        const list = (d?.skippedConflicts ?? []).slice(0, 6);
        if (list.length) {
          msg +=
            '\n' +
            list
              .map(
                (x) =>
                  `• ${new Date(x.at).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}: ${x.message}`
              )
              .join('\n');
        }
        if (sc > 6) msg += '\n…';
      }
      setCreateModal(null);
      alert(msg);
      invalidate();
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      alert(typeof msg === 'string' ? msg : 'Toplu oluşturma başarısız.');
    },
  });

  const [singleRouteId, setSingleRouteId] = useState('');
  const [singleDeparture, setSingleDeparture] = useState('');
  const [singleDriverId, setSingleDriverId] = useState('');
  const [singleVehicleId, setSingleVehicleId] = useState('');
  const [singlePrice, setSinglePrice] = useState(120);

  const singleMut = useMutation({
    mutationFn: createAdminTrip,
    onSuccess: () => {
      setCreateModal(null);
      alert('Sefer eklendi.');
      setSingleDeparture('');
      invalidate();
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      alert(typeof msg === 'string' ? msg : 'Sefer eklenemedi.');
    },
  });

  return (
    <PageShell>
      <AssignmentAuditModal
        tripId={auditTripId}
        routeLabel={auditRouteLabel}
        onClose={() => setAuditTripId(null)}
      />
      <PageHeader
        title="Sefer planlama"
        description="Örnek operasyon: 06:30–22:30 arası belirli aralıklarla toplu sefer oluşturun. Şoför ve araç atamalarını tablodan güncelleyin; çakışma ve müsaitlik kuralları sunucuda denetlenir."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => setCreateModal('bulk')}>
              Toplu sefer oluştur
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setCreateModal('single')}>
              Tek sefer ekle
            </Button>
          </div>
        }
      />

      <Toolbar>
        <Field label="Tarih">
          <Input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
        </Field>
        <Field label="Güzergah filtresi">
          <Select
            className="min-w-[220px]"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
          >
            <option value="">Tüm güzergahlar</option>
            {routes.map((r: { id: string; startCity: string; endCity: string }) => (
              <option key={r.id} value={r.id}>
                {r.startCity} → {r.endCity}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="İşlem yapan (audit)"
          className="min-w-[200px] max-w-md flex-1"
          hint={
            <>
              Boş bırakılırsa kayıtlarda{' '}
              <code className="rounded bg-gray-100 px-1">admin-panel</code> kullanılır.
            </>
          }
        >
          <Input
            type="text"
            placeholder="Örn. Ayşe — dispatch"
            value={actorLabel}
            onChange={(e) => setActorLabel(e.target.value)}
          />
        </Field>
      </Toolbar>

      <Modal
        open={createModal === 'bulk'}
        onClose={() => setCreateModal(null)}
        title="Toplu sefer oluştur"
        wide
        description={
          <>
            Aynı güzergah için seçilen günde, başlangıç–bitiş saatleri arasında sabit aralıklarla sefer üretir.{' '}
            <strong>Her iki yön</strong> için işlemi ayrı çalıştırın (ör. önce Trabzon→Rize, sonra Rize→Trabzon).
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Güzergah" className="sm:col-span-2">
            <Select value={bulkRouteId} onChange={(e) => setBulkRouteId(e.target.value)}>
              <option value="">Seçin</option>
              {routes.map((r: { id: string; startCity: string; endCity: string }) => (
                <option key={r.id} value={r.id}>
                  {r.startCity} → {r.endCity}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tarih">
            <Input type="date" value={bulkDate} onChange={(e) => setBulkDate(e.target.value)} />
          </Field>
          <Field label="Aralık (dk)">
            <Input
              type="number"
              min={5}
              max={180}
              value={bulkInterval}
              onChange={(e) => setBulkInterval(Number(e.target.value) || 30)}
            />
          </Field>
          <Field label="İlk kalkış">
            <Input type="time" value={bulkStart} onChange={(e) => setBulkStart(e.target.value)} />
          </Field>
          <Field label="Son kalkış">
            <Input type="time" value={bulkEnd} onChange={(e) => setBulkEnd(e.target.value)} />
          </Field>
          <Field label="Şoför">
            <Select value={bulkDriverId} onChange={(e) => setBulkDriverId(e.target.value)}>
              <option value="">Seçin</option>
              {driverOptions.map((d: DriverOpt) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Araç">
            <Select value={bulkVehicleId} onChange={(e) => setBulkVehicleId(e.target.value)}>
              <option value="">Seçin</option>
              {vehicles.map((v: VehicleOpt) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Bilet fiyatı (₺)">
            <Input
              type="number"
              min={1}
              value={bulkPrice}
              onChange={(e) => setBulkPrice(Number(e.target.value) || 120)}
            />
          </Field>
          <div className="flex items-end pb-2 sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                checked={bulkSkip}
                onChange={(e) => setBulkSkip(e.target.checked)}
              />
              Aynı saatte kayıt varsa atla
            </label>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            type="button"
            size="lg"
            disabled={bulkMut.isPending || !bulkRouteId || !bulkDriverId || !bulkVehicleId}
            onClick={() =>
              bulkMut.mutate({
                routeId: bulkRouteId,
                date: bulkDate,
                startTime: bulkStart,
                endTime: bulkEnd,
                intervalMinutes: bulkInterval,
                driverId: bulkDriverId,
                vehicleId: bulkVehicleId,
                price: bulkPrice,
                skipIfExists: bulkSkip,
                ...(actorLabel.trim() ? { actorLabel: actorLabel.trim() } : {}),
              })
            }
          >
            {bulkMut.isPending ? 'Oluşturuluyor…' : 'Toplu seferleri oluştur'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={createModal === 'single'}
        onClose={() => setCreateModal(null)}
        title="Tek sefer ekle"
        wide
        description="Özel saat veya ek sefer için."
      >
        <div className="space-y-3">
          <Field label="Güzergah">
            <Select value={singleRouteId} onChange={(e) => setSingleRouteId(e.target.value)}>
              <option value="">Seçin</option>
              {routes.map((r: { id: string; startCity: string; endCity: string }) => (
                <option key={r.id} value={r.id}>
                  {r.startCity} → {r.endCity}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kalkış (yerel)">
            <Input
              type="datetime-local"
              value={singleDeparture}
              onChange={(e) => setSingleDeparture(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Şoför">
              <Select value={singleDriverId} onChange={(e) => setSingleDriverId(e.target.value)}>
                <option value="">Seçin</option>
                {driverOptions.map((d: DriverOpt) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Araç">
              <Select value={singleVehicleId} onChange={(e) => setSingleVehicleId(e.target.value)}>
                <option value="">Seçin</option>
                {vehicles.map((v: VehicleOpt) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Fiyat (₺)">
            <Input
              type="number"
              min={1}
              value={singlePrice}
              onChange={(e) => setSinglePrice(Number(e.target.value) || 120)}
            />
          </Field>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              size="lg"
              disabled={
                singleMut.isPending ||
                !singleRouteId ||
                !singleDeparture ||
                !singleDriverId ||
                !singleVehicleId
              }
              onClick={() => {
                const iso = new Date(singleDeparture).toISOString();
                singleMut.mutate({
                  routeId: singleRouteId,
                  vehicleId: singleVehicleId,
                  driverId: singleDriverId,
                  departureTime: iso,
                  price: singlePrice,
                  ...(actorLabel.trim() ? { actorLabel: actorLabel.trim() } : {}),
                });
              }}
            >
              {singleMut.isPending ? 'Ekleniyor…' : 'Seferi kaydet'}
            </Button>
          </div>
        </div>
      </Modal>

      <Card className="overflow-hidden">
        <CardHeaderRow title="Seferler — atama yönetimi" aside={`${trips.length} kayıt`} />
        {isLoading ? (
          <div className="p-6">
            <LoadingState />
          </div>
        ) : trips.length === 0 ? (
          <div className="p-6">
            <EmptyState>Bu filtrede sefer yok. Toplu oluşturun veya tarih seçin.</EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className={tableHeadRowClass}>
                  <th className={tableThClass}>Kalkış</th>
                  <th className={tableThClass}>Güzergah</th>
                  <th className={tableThClass}>Şoför</th>
                  <th className={tableThClass}>Araç</th>
                  <th className={tableThClass}>Doluluk</th>
                  <th className={tableThClass}>Durum</th>
                  <th className={tableThClass}>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {(trips as TripRow[]).map((t) => (
                  <TripAssignmentRow
                    key={t.id}
                    trip={t}
                    drivers={driverOptions}
                    vehicles={vehicles.map((v: VehicleOpt) => ({
                      id: v.id,
                      plateNumber: v.plateNumber,
                    }))}
                    actorLabel={actorLabel}
                    onUpdated={invalidate}
                    onShowAudit={() => {
                      setAuditTripId(t.id);
                      setAuditRouteLabel(`${t.route.startCity} → ${t.route.endCity}`);
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageShell>
  );
}
