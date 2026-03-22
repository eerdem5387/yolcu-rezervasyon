'use client';

import { MdHelpOutline, MdNotificationsNone, MdSearch, MdSettings } from 'react-icons/md';
import { Input } from '@/components/ui';

export default function Topbar() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white/80 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="relative w-full max-w-md">
        <Input
          className="rounded-xl border-transparent bg-gray-100 py-2.5 pl-10 pr-4 shadow-none focus:border-brand-500 focus:bg-white focus:shadow-sm"
          placeholder="Sefer, araç veya şoför ara…"
          aria-label="Ara"
        />
        <MdSearch
          className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400"
          aria-hidden
        />
      </div>

      <div className="mr-2 hidden items-center gap-8 lg:flex">
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Toplam sefer</p>
          <p className="font-bold text-slate-900">1.284</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Aktif şoför</p>
          <p className="font-bold text-slate-900">42</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Zamanında</p>
          <p className="font-bold text-green-600">%98,4</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          aria-label="Bildirimler"
        >
          <MdNotificationsNone className="h-[22px] w-[22px]" />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          aria-label="Ayarlar"
        >
          <MdSettings className="h-[22px] w-[22px]" />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          aria-label="Yardım"
        >
          <MdHelpOutline className="h-[22px] w-[22px]" />
        </button>
      </div>
    </header>
  );
}
