import { Fragment } from 'react';
import { MdDirectionsBus, MdWarningAmber } from 'react-icons/md';
import { PageShell, PageHeader, Card, CardTitle, Button } from '@/components/ui';

export default function DashboardPage() {
  return (
    <PageShell className="flex h-full min-h-0 flex-col gap-8">
      <PageHeader
        title="Canlı filo yönetimi"
        description="Harita takibi, canlı akış ve haftalık planlama."
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="flex min-h-0 flex-col gap-6 xl:col-span-8">
          <Card className="relative flex min-h-[280px] flex-1 flex-col overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 p-6">
            <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_30%_20%,#94a3b8,transparent_35%),radial-gradient(circle_at_70%_80%,#64748b,transparent_35%)]" />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex gap-2">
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
            <div className="relative z-10 flex flex-1 items-center justify-center gap-16 text-slate-500">
              <MdDirectionsBus className="h-14 w-14 opacity-80" aria-hidden />
              <MdDirectionsBus className="h-14 w-14 opacity-60" aria-hidden />
              <MdWarningAmber className="h-12 w-12 text-amber-500" aria-hidden />
            </div>
            <div className="relative z-10 absolute bottom-6 left-6 flex flex-wrap items-center gap-5 rounded-xl bg-white/90 px-4 py-2 text-sm font-semibold">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-green-500" /> Zamanında (38)
              </span>
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-red-500" /> Geciken (4)
              </span>
            </div>
          </Card>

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
              <div className="font-semibold text-gray-500">Şoför havuzu</div>
              {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => (
                <div key={d} className="text-center font-semibold text-gray-500">
                  {d}
                </div>
              ))}
              {['Ahmet K.', 'Sarah L.', 'Marco R.'].map((driver, idx) => (
                <Fragment key={driver}>
                  <div className="rounded-lg bg-gray-100 p-2 font-semibold">{driver}</div>
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                    <div
                      key={`${driver}-${day}`}
                      className="flex h-9 items-center justify-center rounded-lg border border-dashed border-gray-200"
                    >
                      {idx === 0 && day === 0 ? (
                        <span className="rounded bg-brand-600 px-1 py-0.5 text-[10px] text-white">104</span>
                      ) : null}
                      {idx === 1 && day === 2 ? (
                        <span className="rounded bg-green-600 px-1 py-0.5 text-[10px] text-white">402</span>
                      ) : null}
                    </div>
                  ))}
                </Fragment>
              ))}
            </div>
          </Card>
        </section>

        <aside className="flex min-h-0 flex-col overflow-hidden xl:col-span-4">
          <Card className="flex max-h-[560px] min-h-0 flex-1 flex-col overflow-hidden xl:max-h-none xl:flex-none">
            <div className="border-b border-gray-100 px-5 py-4">
              <CardTitle>Canlı akış</CardTitle>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {[
                ['Gecikme', 'Şoför Ahmet, durak A için 10 dk gecikiyor.', 'Şimdi', 'red'],
                ['Tamamlandı', '402 seferi merkezi durakta tamamlandı.', '5 dk önce', 'green'],
                ['Atama', 'Sarah L. 108 numaralı hatta atandı.', '12 dk önce', 'blue'],
                ['Sistem', '12 no’lu araç bakım alanına girdi.', '20 dk önce', 'slate'],
              ].map(([tag, text, time, color], i) => (
                <div
                  key={i}
                  className={`rounded-xl border-l-4 bg-gray-50 p-4 ${
                    color === 'red'
                      ? 'border-red-500'
                      : color === 'green'
                        ? 'border-green-500'
                        : color === 'blue'
                          ? 'border-blue-500'
                          : 'border-slate-500'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase">{tag}</span>
                    <span className="text-[11px] text-gray-500">{time}</span>
                  </div>
                  <p className="text-sm text-gray-700">{text}</p>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
