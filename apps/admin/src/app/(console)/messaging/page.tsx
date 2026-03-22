'use client';

import { useState } from 'react';
import { MdFiberManualRecord } from 'react-icons/md';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAdminDrivers, getDriverMessages, sendDriverMessage } from '@/lib/api';
import { PageShell, PageHeader, Card, Button, Input, Badge, LoadingState, EmptyState } from '@/components/ui';

export default function MessagingPage() {
  const [inputText, setInputText] = useState('');
  const queryClient = useQueryClient();

  const { data: drivers = [], isLoading: isDriversLoading } = useQuery({
    queryKey: ['admin-drivers-messaging'],
    queryFn: getAdminDrivers,
  });

  const selectedDriver = drivers[0];

  const { data: messages = [], isLoading: isMessagesLoading } = useQuery({
    queryKey: ['driver-messages', selectedDriver?.id],
    queryFn: () => getDriverMessages(selectedDriver.id),
    enabled: !!selectedDriver?.id,
  });

  const sendMessage = () => {
    if (!inputText.trim() || !selectedDriver?.id) return;
    sendDriverMessage(selectedDriver.id, inputText.trim()).then(() => {
      setInputText('');
      queryClient.invalidateQueries({ queryKey: ['driver-messages', selectedDriver.id] });
    });
  };

  return (
    <PageShell className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Şoför mesajlaşma"
        description="Canlı bildirim, talimat ve hızlı koordinasyon."
      />

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1">
          {/* Driver list */}
          <div className="flex w-72 shrink-0 flex-col border-r border-gray-100 bg-slate-50">
            <div className="border-b border-gray-100 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Şoför listesi</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {isDriversLoading ? (
                <div className="p-4">
                  <LoadingState />
                </div>
              ) : (
                drivers.map((driver: any) => (
                  <button
                    key={driver.id}
                    type="button"
                    onClick={() =>
                      queryClient.setQueryData(
                        ['admin-drivers-messaging'],
                        [driver, ...drivers.filter((d: any) => d.id !== driver.id)]
                      )
                    }
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-100 ${
                      selectedDriver?.id === driver.id ? 'border-r-4 border-brand-600 bg-brand-50' : ''
                    }`}
                  >
                    <div className="relative">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                        {driver.name.charAt(0)}
                      </div>
                      <div
                        className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                          driver.online ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{driver.name}</p>
                      <p className="truncate text-xs text-gray-500">
                        {driver.phone} · {driver.online ? 'Çevrimiçi' : 'Çevrimdışı'}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chat */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {selectedDriver?.name?.charAt(0) ?? '?'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedDriver?.name ?? 'Şoför seçin'}
                  </p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                    <span>{selectedDriver?.phone ?? ''}</span>
                    <span className="text-gray-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MdFiberManualRecord
                        className={selectedDriver?.online ? 'text-green-500' : 'text-gray-400'}
                        size={10}
                        aria-hidden
                      />
                      {selectedDriver?.online ? 'Çevrimiçi' : 'Çevrimdışı'}
                    </span>
                  </p>
                </div>
              </div>
              <Badge variant="success">Canlı</Badge>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gray-50/40 p-5">
              {isMessagesLoading ? (
                <div className="flex h-full items-center justify-center">
                  <LoadingState />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <EmptyState>Henüz mesaj yok.</EmptyState>
                </div>
              ) : (
                messages.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.from === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm ${
                        msg.from === 'admin'
                          ? 'rounded-br-md bg-brand-700 text-white shadow'
                          : 'rounded-bl-md bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <p
                        className={`mt-1 text-xs ${msg.from === 'admin' ? 'text-white/60' : 'text-gray-400'}`}
                      >
                        {msg.time}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-3 border-t border-gray-100 p-5">
              <Input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder={`${selectedDriver?.name ?? 'Şoföre'} mesaj gönder…`}
                className="flex-1"
              />
              <Button type="button" onClick={sendMessage} disabled={!inputText.trim()}>
                Gönder
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </PageShell>
  );
}
