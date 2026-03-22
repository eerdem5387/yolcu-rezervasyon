import type { ReactNode } from 'react';
import { MdTrendingDown, MdTrendingFlat, MdTrendingUp } from 'react-icons/md';

interface StatsCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  trend?: string;
  trendUp?: boolean;
}

export default function StatsCard({ title, value, icon, trend, trendUp }: StatsCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 [&_svg]:h-6 [&_svg]:w-6">
          {icon}
        </span>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-1 rounded-full ${
              trendUp
                ? 'bg-green-50 text-green-600'
                : trend === '0'
                ? 'bg-gray-50 text-gray-500'
                : 'bg-red-50 text-red-600'
            }`}
          >
            {trendUp ? (
              <MdTrendingUp className="h-3.5 w-3.5" aria-hidden />
            ) : trend === '0' ? (
              <MdTrendingFlat className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <MdTrendingDown className="h-3.5 w-3.5" aria-hidden />
            )}
            {trend}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{title}</p>
    </div>
  );
}
