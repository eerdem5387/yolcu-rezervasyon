'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { IconType } from 'react-icons';
import {
  MdAltRoute,
  MdCalendarMonth,
  MdChat,
  MdDirectionsBus,
  MdEventBusy,
  MdMap,
  MdPerson,
  MdSettings,
  MdSpaceDashboard,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui';

const NAV_ITEMS: { href: string; icon: IconType; label: string }[] = [
  { href: '/', icon: MdSpaceDashboard, label: 'Panel' },
  { href: '/fleet', icon: MdMap, label: 'Canlı takip' },
  { href: '/drivers', icon: MdPerson, label: 'Şoförler' },
  { href: '/routes', icon: MdAltRoute, label: 'Güzergahlar' },
  { href: '/scheduler', icon: MdCalendarMonth, label: 'Sefer planlama' },
  { href: '/operations', icon: MdEventBusy, label: 'Müsaitlik' },
  { href: '/messaging', icon: MdChat, label: 'Mesajlar' },
  { href: '/settings', icon: MdSettings, label: 'Ayarlar' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-50 text-slate-900 flex flex-col min-h-screen shrink-0 border-r border-gray-200">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <MdDirectionsBus className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <p className="font-black text-2xl leading-tight tracking-tight text-slate-900">RouteMaster</p>
            <p className="text-[11px] text-slate-500 leading-tight uppercase tracking-[0.16em]">Filo yönetimi</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-r-xl text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-gray-200 text-slate-900'
                  : 'text-slate-500 hover:bg-gray-100 hover:text-slate-900'
              )}
            >
              <Icon
                className={cn('h-5 w-5 shrink-0', isActive ? 'text-brand-600' : 'text-slate-500')}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-200">
        <Button type="button" size="lg" className="mb-4 w-full">
          Yeni sevk
        </Button>
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center text-sm font-bold text-white">
            A
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Alex Chen</p>
            <p className="text-xs text-slate-500">Filo Direktoru</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
