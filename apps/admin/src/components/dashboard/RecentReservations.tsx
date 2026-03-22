'use client';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
  ONBOARD: 'bg-green-50 text-green-700 border border-green-200',
  MISSED: 'bg-red-50 text-red-700 border border-red-200',
  COMPLETED: 'bg-blue-50 text-blue-700 border border-blue-200',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Bekliyor',
  ONBOARD: 'Bindi',
  MISSED: 'Kaçırdı',
  COMPLETED: 'Tamamlandı',
};

const MOCK_DATA = [
  { id: '1', name: 'Mehmet Yılmaz', route: 'Trabzon → Rize', seat: 3, stop: 'Araklı', status: 'ONBOARD', time: '08:14' },
  { id: '2', name: 'Ayşe Demir', route: 'Trabzon → Rize', seat: 7, stop: 'Yomra', status: 'PENDING', time: '08:30' },
  { id: '3', name: 'Kemal Koç', route: 'Trabzon → Rize', seat: 12, stop: 'Of', status: 'MISSED', time: '08:55' },
  { id: '4', name: 'Fatma Çelik', route: 'Rize → Trabzon', seat: 2, stop: 'Çayeli', status: 'COMPLETED', time: '09:10' },
  { id: '5', name: 'Hasan Şahin', route: 'Trabzon → Rize', seat: 9, stop: 'Sürmene', status: 'PENDING', time: '09:25' },
];

export default function RecentReservations() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Son Rezervasyonlar</h2>
        <a href="/reservations" className="text-sm text-brand-500 hover:underline font-medium">
          Tümünü gör →
        </a>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-6 py-3 font-medium">Yolcu</th>
              <th className="px-6 py-3 font-medium">Güzergah</th>
              <th className="px-6 py-3 font-medium">Koltuk</th>
              <th className="px-6 py-3 font-medium">Biniş Noktası</th>
              <th className="px-6 py-3 font-medium">Saat</th>
              <th className="px-6 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {MOCK_DATA.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-3 font-medium text-gray-900">{row.name}</td>
                <td className="px-6 py-3 text-gray-600">{row.route}</td>
                <td className="px-6 py-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-brand-50 text-brand-600 font-bold text-xs">
                    {row.seat}
                  </span>
                </td>
                <td className="px-6 py-3 text-gray-600">{row.stop}</td>
                <td className="px-6 py-3 text-gray-600 font-mono">{row.time}</td>
                <td className="px-6 py-3">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[row.status]}`}>
                    {STATUS_LABELS[row.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
