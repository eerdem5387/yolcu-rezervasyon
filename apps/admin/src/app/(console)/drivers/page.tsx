'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createAdminDriver, getAdminDrivers, resendDriverInvite } from '@/lib/api';
import {
  PageShell,
  PageHeader,
  Card,
  CardTitle,
  CardContent,
  Field,
  Input,
  Button,
  Badge,
  Callout,
  LoadingState,
  Modal,
} from '@/components/ui';

export default function DriversPage() {
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: getAdminDrivers,
  });

  const createMut = useMutation({
    mutationFn: createAdminDriver,
    onSuccess: (res) => {
      const devUrl = res?.data?.setupUrl;
      setInviteOpen(false);
      setFormMsg({
        type: 'ok',
        text: devUrl
          ? `Şoför oluşturuldu. Geliştirme ortamı kurulum linki: ${devUrl}`
          : 'Şoför oluşturuldu ve davet e-postası gönderildi.',
      });
      setName('');
      setEmail('');
      setPhone('');
      queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setFormMsg({ type: 'err', text: msg ?? 'İşlem başarısız.' });
    },
  });

  const resendMut = useMutation({
    mutationFn: resendDriverInvite,
    onSuccess: (res) => {
      const devUrl = res?.data?.setupUrl;
      alert(
        devUrl
          ? `Yeni davet gönderildi.\nGeliştirme linki:\n${devUrl}`
          : 'Yeni davet e-postası gönderildi.'
      );
      queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
    },
    onError: () => alert('Davet gönderilemedi.'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    createMut.mutate({ name: name.trim(), email: email.trim(), phone: phone.trim() });
  };

  return (
    <PageShell>
      <PageHeader
        title="Şoförler"
        description="Davet e-postası ile güvenli hesap kurulumu (SMS yok)."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setFormMsg(null);
              setInviteOpen(true);
            }}
          >
            Yeni şoför daveti
          </Button>
        }
      />

      {formMsg?.type === 'ok' ? (
        <Callout variant="success" className="mb-6">
          {formMsg.text}
        </Callout>
      ) : null}

      <Modal
        open={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setFormMsg(null);
        }}
        title="Yeni şoför daveti"
        wide
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Ad soyad" className="md:col-span-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </Field>
          <div className="md:col-span-2 space-y-2">
            <Callout variant="warning">
              <strong className="font-semibold">Önemli:</strong> Belirttiğiniz e-posta adresinin ilgili
              kullanıcı tarafından erişilebilir olduğundan emin olun. Kullanıcıya{' '}
              <strong>davet bağlantısı</strong> içeren bir e-posta gönderilecektir.
            </Callout>
            <Field label="E-posta">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="off"
              />
            </Field>
          </div>
          <Field
            label="Cep telefonu (Türkiye)"
            hint="Şoför, davet sayfasında bu numarayı doğrulayacak; sistemde kayıtlı numara ile birebir eşleşmelidir."
            className="md:col-span-2"
          >
            <Input
              type="tel"
              placeholder="05xx xxx xx xx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </Field>
          <div className="md:col-span-2 flex flex-wrap gap-2">
            <Button type="submit" disabled={createMut.isPending} size="lg">
              {createMut.isPending ? 'Gönderiliyor…' : 'Şoför ekle ve davet gönder'}
            </Button>
            <Button type="button" variant="secondary" size="lg" onClick={() => setInviteOpen(false)}>
              İptal
            </Button>
          </div>
        </form>
        {formMsg?.type === 'err' && inviteOpen ? (
          <Callout variant="error" className="mt-4">
            {formMsg.text}
          </Callout>
        ) : null}
      </Modal>

      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(data ?? []).map((d: any) => (
            <Card key={d.id} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{d.name}</h3>
                <Badge variant={d.online ? 'success' : 'neutral'}>
                  {d.online ? 'Çevrimiçi' : 'Çevrimdışı'}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-gray-600">{d.phone}</p>
              <p className="text-sm text-gray-600">{d.email}</p>
              <p className="mt-2 text-xs">
                {d.driverSetupComplete ? (
                  <span className="font-medium text-green-700">Hesap kurulumu tamam</span>
                ) : d.hasPendingInvite ? (
                  <span className="font-medium text-amber-700">Davet beklemede / e-posta gönderildi</span>
                ) : (
                  <span className="font-medium text-red-600">Aktif davet yok — yeniden gönderin</span>
                )}
              </p>
              {d.activeTrip ? (
                <p className="mt-2 text-sm font-medium text-brand-700">
                  Aktif sefer: {d.activeTrip.route?.startCity} → {d.activeTrip.route?.endCity}
                </p>
              ) : (
                <p className="mt-2 text-sm text-gray-500">Aktif sefer yok</p>
              )}
              {!d.driverSetupComplete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-3 px-0"
                  onClick={() => resendMut.mutate(d.id)}
                  disabled={resendMut.isPending}
                >
                  Daveti yeniden gönder
                </Button>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
