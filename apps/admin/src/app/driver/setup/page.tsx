'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

function DriverSetupForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [linkValid, setLinkValid] = useState<boolean | null>(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateLink = useCallback(async () => {
    if (!token || token.length < 32) {
      setLinkValid(false);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/auth/driver-invite/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const json = await res.json();
      setLinkValid(Boolean(json?.data?.valid));
    } catch {
      setLinkValid(false);
    }
  }, [token]);

  useEffect(() => {
    validateLink();
  }, [validateLink]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== password2) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    if (password.length < 10) {
      setError('Şifre en az 10 karakter olmalıdır.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/driver-invite/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, phone, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? 'İşlem başarısız.');
        return;
      }
      setDone(true);
    } catch {
      setError('Bağlantı hatası. Tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Geçersiz bağlantı</h1>
        <p className="text-slate-600 mt-2">Davet bağlantısı eksik veya hatalı.</p>
      </div>
    );
  }

  if (linkValid === null) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-slate-600">
        Bağlantı kontrol ediliyor…
      </div>
    );
  }

  if (linkValid === false) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Bağlantı kullanılamıyor</h1>
        <p className="text-slate-600 mt-2">
          Davet süresi dolmuş, bağlantı daha önce kullanılmış olabilir. Yöneticinizden yeni davet isteyin.
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-green-800">Hesabınız hazır</h1>
        <p className="text-slate-600 mt-3">
          Mobil uygulamayı açın, <strong>Şoför girişi</strong> seçeneğinden e-posta adresiniz ve belirlediğiniz şifre ile
          giriş yapın.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Şoför hesabı kurulumu</h1>
        <p className="text-sm text-slate-600 mt-2">
          Kayıtlı <strong>telefon numaranızı</strong> girin. Sistemdeki numara ile eşleşirse şifrenizi belirleyebilirsiniz.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Telefon
            </label>
            <input
              type="tel"
              autoComplete="tel"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-brand-600"
              placeholder="Örn. 05xx xxx xx xx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Yeni şifre
            </label>
            <input
              type="password"
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-brand-600"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={10}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Şifre tekrar
            </label>
            <input
              type="password"
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-brand-600"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              required
              minLength={10}
            />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-600 text-white font-bold py-3.5 disabled:opacity-60"
          >
            {loading ? 'Kaydediliyor…' : 'Şifremi kaydet'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function DriverSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600">Yükleniyor…</div>
      }
    >
      <DriverSetupForm />
    </Suspense>
  );
}
