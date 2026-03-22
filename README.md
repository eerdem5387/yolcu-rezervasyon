# Yolcu Rezervasyon SaaS

Trabzon-Rize hattı gibi şehirlerarası kısa mesafe taşımacılığında rezervasyon, koltuk ve durak yönetimi platformu.

## Monorepo Yapısı

```
yolcu-rezervasyon/
├── apps/
│   ├── mobile/          # React Native (Expo) — Yolcu + Şoför uygulaması
│   └── admin/           # Next.js 14 + Tailwind — Admin paneli
├── packages/
│   ├── types/           # Paylaşılan TypeScript tipleri
│   └── api/             # Node.js + Express + Prisma + Socket.io API
├── package.json         # Yarn workspaces kök
└── tsconfig.base.json
```

## Hızlı Başlangıç

### 1. Bağımlılıkları yükle

```bash
yarn install
```

### 2. Veritabanı kurulumu

```bash
# packages/api/.env dosyasını oluştur
cp packages/api/.env.example packages/api/.env
# DATABASE_URL'i düzenle

# Prisma migration
yarn db:migrate

# Seed (örnek veri)
yarn db:seed
```

### 3. Geliştirme sunucularını başlat

```bash
# API (http://localhost:4000)
yarn dev:api

# Admin panel (http://localhost:3000)
yarn dev:admin

# Expo mobil
yarn dev:mobile
```

## Temel Özellikler

| Özellik | Durum |
|---------|-------|
| Prisma/PostgreSQL şeması | ✅ |
| JWT kimlik doğrulama | ✅ |
| Koltuk haritası (SeatPicker) | ✅ |
| Durak seçimi (StopPicker) | ✅ |
| Socket.io canlı konum | ✅ |
| Admin Fleet Monitor | ✅ |
| Admin Mesajlaşma | ✅ |
| Şoför daveti (e-posta + web kurulum, SMS yok) | ✅ |

## Şoför hesabı (SMS olmadan)

1. Admin **Şoförler** sayfasından ad, zorunlu e-posta ve zorunlu telefon ile şoför ekler; davet e-postası gider (geliştirmede SMTP yoksa konsola link düşer ve API yanıtında `setupUrl` olabilir).
2. Şoför bağlantıya tıklar: **`/driver/setup?token=...`** (admin web, kenar çubuğu yok).
3. Kayıtlı **telefon** ile eşleşme + **şifre** belirleme (token tek kullanımlık, süreli, DB’de yalnızca hash).
4. Mobil uygulamada **Şoför girişi** → e-posta + şifre.

**Üretim:** `SMTP_HOST` vb. tanımlı olmalıdır; aksi halde şoför oluşturma/davet reddedilir.

### Şoför mobil API (`Authorization: Bearer <jwt>`, rol `DRIVER`)

| Metot | Açıklama |
|--------|-----------|
| `GET /api/driver/dashboard` | Aktif veya en yakın planlı sefer, yolcu listesi, sıradaki biniş |
| `PATCH /api/driver/trips/:tripId/status` | Sefer durumu (`IN_PROGRESS`, `COMPLETED`, …) |
| `GET /api/driver/messages` | Operasyon mesajları |
| `POST /api/driver/messages` | Şoförden mesaj (`{ "text": "..." }`) |

Yolcu alındı / gelmedi: `PATCH /api/reservations/:id/status` (`ONBOARD` / `MISSED`) — yalnızca ilgili seferin şoförü.

### Admin — sefer planlama API

| Metot | Açıklama |
|--------|-----------|
| `GET /api/admin/scheduler?date=YYYY-MM-DD&routeId=` | Seçilen İstanbul günü (+ opsiyonel güzergah) seferleri |
| `GET /api/admin/vehicles` | Aktif araç listesi |
| `POST /api/admin/trips/bulk` | Aralıklı toplu sefer (tarih, ilk/son saat, `intervalMinutes`, şoför, araç, fiyat) |
| `POST /api/admin/trips` | Tek sefer |
| `PATCH /api/admin/trips/:id` | Şoför / araç / kalkış / fiyat / durum güncelleme |
| `DELETE /api/admin/trips/:id` | Rezervasyonsuz ve devam etmeyen seferi silme |

Seed sonrası **Rize → Trabzon** güzergahı da oluşturulur; iki yön için toplu oluşturmayı ayrı çalıştırın.

## Veritabanı Modelleri

- **User** — PASSENGER / DRIVER / ADMIN rolleri
- **Route** — Güzergah (startCity, endCity, stops)
- **Stop** — Durak (lat/lng, sıra numarası)
- **Vehicle** — SPRINTER_15 veya BUS_40
- **Trip** — Sefer (route + vehicle + driver + departureTime)
- **Reservation** — Rezervasyon (seatNumber, pickupPoint, status)
- **DriverLocation** — Canlı GPS (upsert per trip)
- **DriverInvite** — Şoför davet token’ı (hash), süre, kullanım zamanı

## Ortam Değişkenleri

### packages/api/.env
```
DATABASE_URL=postgresql://...
JWT_SECRET=...
PORT=4000
CLIENT_URL=http://localhost:3000
DRIVER_SETUP_BASE_URL=http://localhost:3000
# Üretimde zorunlu (şoför daveti):
# SMTP_HOST=...
# SMTP_PORT=587
# SMTP_USER=...
# SMTP_PASS=...
# SMTP_FROM="Yolcu Rezervasyon <noreply@...>"
```

### apps/admin/.env.local
```
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_GOOGLE_MAPS_KEY=...
```

### apps/mobile/.env
```
EXPO_PUBLIC_API_URL=http://localhost:4000/api
```
