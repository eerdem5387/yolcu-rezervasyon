'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminRoutes, createAdminRoute } from '@/lib/api';
import {
  PageShell,
  PageHeader,
  Card,
  Field,
  Input,
  Button,
  Badge,
  LoadingState,
  EmptyState,
  Callout,
  Modal,
} from '@/components/ui';

type StopDraft = { name: string; latitude: string; longitude: string };

const emptyStop = (): StopDraft => ({ name: '', latitude: '', longitude: '' });

export default function RoutesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [startCity, setStartCity] = useState('');
  const [endCity, setEndCity] = useState('');
  const [distanceKm, setDistanceKm] = useState('100');
  const [estimatedMinutes, setEstimatedMinutes] = useState('120');
  const [stops, setStops] = useState<StopDraft[]>([emptyStop(), emptyStop()]);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-routes'],
    queryFn: getAdminRoutes,
  });

  const createMut = useMutation({
    mutationFn: createAdminRoute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-routes'] });
      setCreateOpen(false);
      setStartCity('');
      setEndCity('');
      setDistanceKm('100');
      setEstimatedMinutes('120');
      setStops([emptyStop(), emptyStop()]);
      setFormMsg({ type: 'ok', text: 'Güzergah kaydedildi.' });
    },
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setFormMsg({ type: 'err', text: typeof msg === 'string' ? msg : 'Kayıt başarısız.' });
    },
  });

  const parseNum = (s: string) => {
    const n = Number(String(s).replace(',', '.'));
    return Number.isFinite(n) ? n : NaN;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);

    const km = parseNum(distanceKm);
    const mins = Math.round(parseNum(estimatedMinutes));
    if (!startCity.trim() || !endCity.trim()) {
      setFormMsg({ type: 'err', text: 'Başlangıç ve bitiş şehir girin.' });
      return;
    }
    if (!(km > 0) || !(mins > 0)) {
      setFormMsg({ type: 'err', text: 'Mesafe ve süre pozitif sayı olmalı.' });
      return;
    }

    const parsedStops = stops
      .map((s) => ({
        name: s.name.trim(),
        lat: parseNum(s.latitude),
        lng: parseNum(s.longitude),
      }))
      .filter((s) => s.name.length > 0);

    if (parsedStops.length < 1) {
      setFormMsg({ type: 'err', text: 'En az bir durak adı girin.' });
      return;
    }

    for (const s of parsedStops) {
      if (!Number.isFinite(s.lat) || s.lat < -90 || s.lat > 90) {
        setFormMsg({ type: 'err', text: `Geçersiz enlem: ${s.name}` });
        return;
      }
      if (!Number.isFinite(s.lng) || s.lng < -180 || s.lng > 180) {
        setFormMsg({ type: 'err', text: `Geçersiz boylam: ${s.name}` });
        return;
      }
    }

    createMut.mutate({
      startCity: startCity.trim(),
      endCity: endCity.trim(),
      distanceKm: km,
      estimatedMinutes: mins,
      stops: parsedStops.map((s) => ({ name: s.name, latitude: s.lat, longitude: s.lng })),
    });
  };

  return (
    <PageShell>
      <PageHeader
        title="Güzergahlar"
        description="Hat tanımları ve duraklar. Yeni güzergah sefer planlama ve rezervasyonlarda seçilebilir."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setFormMsg(null);
              setCreateOpen(true);
            }}
          >
            Yeni güzergah
          </Button>
        }
      />

      {formMsg?.type === 'ok' ? (
        <Callout variant="success" className="mb-6">
          {formMsg.text}
        </Callout>
      ) : null}

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setFormMsg(null);
        }}
        title="Yeni güzergah ekle"
        wide
        description="Durak sırası listedeki sıraya göre kaydedilir (ilk satır kalkışa yakın, son satır varışa yakın). Koordinatları haritadan kopyalayabilirsiniz."
      >
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Başlangıç (şehir)">
                <Input value={startCity} onChange={(e) => setStartCity(e.target.value)} placeholder="Örn. Trabzon" />
              </Field>
              <Field label="Bitiş (şehir)">
                <Input value={endCity} onChange={(e) => setEndCity(e.target.value)} placeholder="Örn. Rize" />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Mesafe (km)" hint="Yaklaşık hat mesafesi.">
                <Input
                  inputMode="decimal"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                />
              </Field>
              <Field label="Tahmini süre (dk)" hint="Sefer süresi; çakışma kontrolünde kullanılır.">
                <Input
                  inputMode="numeric"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                />
              </Field>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Duraklar</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setStops((prev) => [...prev, emptyStop()])}
                >
                  + Durak ekle
                </Button>
              </div>
              <div className="space-y-3">
                {stops.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-gray-100 bg-gray-50/80 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <Field label={`Durak ${idx + 1} — ad`}>
                        <Input
                          value={row.name}
                          onChange={(e) => {
                            const v = e.target.value;
                            setStops((prev) => prev.map((r, i) => (i === idx ? { ...r, name: v } : r)));
                          }}
                          placeholder="Örn. Merkez otogar"
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-3">
                      <Field label="Enlem">
                        <Input
                          inputMode="decimal"
                          value={row.latitude}
                          onChange={(e) => {
                            const v = e.target.value;
                            setStops((prev) => prev.map((r, i) => (i === idx ? { ...r, latitude: v } : r)));
                          }}
                          placeholder="41.0…"
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-3">
                      <Field label="Boylam">
                        <Input
                          inputMode="decimal"
                          value={row.longitude}
                          onChange={(e) => {
                            const v = e.target.value;
                            setStops((prev) => prev.map((r, i) => (i === idx ? { ...r, longitude: v } : r)));
                          }}
                          placeholder="39.7…"
                        />
                      </Field>
                    </div>
                    <div className="flex items-end justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="px-2 text-red-600"
                        disabled={stops.length <= 1}
                        onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Sil
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" disabled={createMut.isPending}>
                {createMut.isPending ? 'Kaydediliyor…' : 'Güzergahı kaydet'}
              </Button>
              <Button type="button" variant="secondary" size="lg" onClick={() => setCreateOpen(false)}>
                İptal
              </Button>
            </div>
          </form>

          {formMsg?.type === 'err' && createOpen ? (
            <Callout variant="error" className="mt-4">
              {formMsg.text}
            </Callout>
          ) : null}
      </Modal>

      <h2 className="mb-3 text-base font-semibold text-gray-900">Kayıtlı güzergahlar</h2>

      {isLoading ? (
        <LoadingState />
      ) : (data ?? []).length === 0 ? (
        <EmptyState>Henüz güzergah yok.</EmptyState>
      ) : (
        <div className="space-y-3">
          {(data ?? []).map((r: any) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">
                  {r.startCity} → {r.endCity}
                </h3>
                <Badge variant="info">{r.distanceKm} km</Badge>
              </div>
              <p className="mt-1 text-sm text-gray-600">
                Tahmini süre: {r.estimatedMinutes} dk · Durak: {r.stopCount} · Sefer: {r.tripCount}
              </p>
              <p className="mt-2 text-xs text-gray-500">{r.stops.map((s: any) => s.name).join(' · ')}</p>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
