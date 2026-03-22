import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { generateDriverInviteToken } from '../lib/invite-token';
import { normalizeTrPhone } from '../lib/phone';
import { sendDriverInviteEmail } from '../lib/mail';
import { addDriverMessage, getDriverMessages } from '../lib/driver-messages';
import { istanbulDayBounds } from '../lib/trip-schedule-helpers';

const router = Router();

const CreateDriverSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
});

router.get('/drivers', async (_req, res) => {
  const drivers = await prisma.user.findMany({
    where: { role: 'DRIVER' },
    include: {
      driverTrips: {
        include: { vehicle: true, route: true },
        orderBy: { departureTime: 'desc' },
        take: 1,
      },
      driverInvites: {
        where: { usedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  res.json({
    success: true,
    data: drivers.map((d) => ({
      id: d.id,
      name: d.name,
      phone: d.phone,
      email: d.email,
      online: true,
      activeTrip: d.driverTrips[0] ?? null,
      driverSetupComplete: Boolean(d.passwordHash),
      hasPendingInvite: d.driverInvites.length > 0,
    })),
  });
});

router.post('/drivers', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.env.SMTP_HOST) {
      res.status(503).json({
        success: false,
        message: 'Üretim ortamında şoför daveti için SMTP_HOST yapılandırılmalıdır.',
      });
      return;
    }

    const body = CreateDriverSchema.parse(req.body);
    const phone = normalizeTrPhone(body.phone);
    if (!phone) {
      res.status(400).json({ success: false, message: 'Geçerli bir Türkiye cep telefonu girin.' });
      return;
    }
    const email = body.email.toLowerCase().trim();

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] },
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'Bu e-posta veya telefon zaten kayıtlı.' });
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: body.name.trim(),
        email,
        phone,
        role: 'DRIVER',
        passwordHash: null,
      },
    });

    await prisma.driverInvite.deleteMany({
      where: { userId: user.id, usedAt: null },
    });

    const { raw, hash } = generateDriverInviteToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.driverInvite.create({
      data: {
        tokenHash: hash,
        userId: user.id,
        expiresAt,
      },
    });

    const base = (process.env.DRIVER_SETUP_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    const setupUrl = `${base}/driver/setup?token=${encodeURIComponent(raw)}`;

    try {
      await sendDriverInviteEmail({
        to: user.email,
        driverName: user.name,
        setupUrl,
      });
    } catch (mailErr) {
      console.error('[admin/drivers] E-posta gönderilemedi:', mailErr);
      await prisma.driverInvite.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
      res.status(502).json({
        success: false,
        message:
          'Şoför kaydı oluşturulamadı: davet e-postası gönderilemedi. SMTP ayarlarını kontrol edin veya geliştirme ortamında SMTP olmadan deneyin.',
      });
      return;
    }

    res.status(201).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        inviteExpiresAt: expiresAt,
        ...(process.env.NODE_ENV === 'development' ? { setupUrl } : {}),
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: 'Geçersiz veri.' });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

router.post('/drivers/:id/resend-invite', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.env.SMTP_HOST) {
      res.status(503).json({
        success: false,
        message: 'Üretim ortamında davet e-postası için SMTP_HOST yapılandırılmalıdır.',
      });
      return;
    }

    const user = await prisma.user.findFirst({
      where: { id: req.params.id, role: 'DRIVER' },
    });
    if (!user) {
      res.status(404).json({ success: false, message: 'Şoför bulunamadı.' });
      return;
    }

    if (!user.passwordHash) {
      await prisma.driverInvite.deleteMany({ where: { userId: user.id, usedAt: null } });
    } else {
      res.status(400).json({ success: false, message: 'Bu şoför hesabı zaten kurulmuş; davet gerekmez.' });
      return;
    }

    const { raw, hash } = generateDriverInviteToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.driverInvite.create({
      data: {
        tokenHash: hash,
        userId: user.id,
        expiresAt,
      },
    });

    const base = (process.env.DRIVER_SETUP_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    const setupUrl = `${base}/driver/setup?token=${encodeURIComponent(raw)}`;

    try {
      await sendDriverInviteEmail({
        to: user.email,
        driverName: user.name,
        setupUrl,
      });
    } catch (mailErr) {
      console.error('[admin/drivers resend] E-posta gönderilemedi:', mailErr);
      await prisma.driverInvite.deleteMany({ where: { tokenHash: hash } });
      res.status(502).json({ success: false, message: 'Davet e-postası gönderilemedi.' });
      return;
    }

    res.json({
      success: true,
      data: {
        inviteExpiresAt: expiresAt,
        ...(process.env.NODE_ENV === 'development' ? { setupUrl } : {}),
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

router.get('/routes', async (_req, res) => {
  const routes = await prisma.route.findMany({
    include: {
      stops: { orderBy: { order: 'asc' } },
      _count: { select: { trips: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: routes.map((r) => ({
      id: r.id,
      startCity: r.startCity,
      endCity: r.endCity,
      distanceKm: r.distanceKm,
      estimatedMinutes: r.estimatedMinutes,
      stopCount: r.stops.length,
      tripCount: r._count.trips,
      stops: r.stops,
    })),
  });
});

const CreateRouteStopSchema = z.object({
  name: z.string().trim().min(1).max(200),
  latitude: z.coerce.number().gte(-90).lte(90),
  longitude: z.coerce.number().gte(-180).lte(180),
});

const CreateRouteSchema = z.object({
  startCity: z.string().trim().min(1).max(120),
  endCity: z.string().trim().min(1).max(120),
  distanceKm: z.coerce.number().positive(),
  estimatedMinutes: z.coerce.number().int().positive(),
  stops: z.array(CreateRouteStopSchema).min(1).max(80),
});

router.post('/routes', async (req, res) => {
  try {
    const body = CreateRouteSchema.parse(req.body);

    const route = await prisma.route.create({
      data: {
        startCity: body.startCity,
        endCity: body.endCity,
        distanceKm: body.distanceKm,
        estimatedMinutes: body.estimatedMinutes,
        stops: {
          create: body.stops.map((s, index) => ({
            name: s.name,
            latitude: s.latitude,
            longitude: s.longitude,
            order: index,
          })),
        },
      },
      include: {
        stops: { orderBy: { order: 'asc' } },
        _count: { select: { trips: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: {
        id: route.id,
        startCity: route.startCity,
        endCity: route.endCity,
        distanceKm: route.distanceKm,
        estimatedMinutes: route.estimatedMinutes,
        stopCount: route.stops.length,
        tripCount: route._count.trips,
        stops: route.stops,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: err.errors[0]?.message ?? 'Geçersiz veri.',
        details: err.errors,
      });
      return;
    }
    if (err && typeof err === 'object' && 'code' in err && (err as { code: string }).code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'Bu başlangıç ve bitiş şehir çifti için zaten bir güzergah var.',
      });
      return;
    }
    res.status(500).json({ success: false, message: 'Güzergah oluşturulamadı.' });
  }
});

router.get('/reservations', async (_req, res) => {
  const reservations = await prisma.reservation.findMany({
    include: {
      passenger: { select: { id: true, name: true, phone: true, email: true } },
      trip: {
        include: {
          route: true,
          driver: { select: { id: true, name: true } },
          vehicle: true,
        },
      },
      pickupPoint: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: reservations });
});

router.get('/scheduler', async (req, res) => {
  const { startDate, endDate, date, routeId } = req.query as Record<string, string | undefined>;

  let start: Date;
  let end: Date;
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const b = istanbulDayBounds(date);
    start = b.start;
    end = b.end;
  } else {
    start = startDate ? new Date(startDate) : new Date();
    end = endDate ? new Date(endDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }

  const trips = await prisma.trip.findMany({
    where: {
      departureTime: {
        gte: start,
        lte: end,
      },
      ...(routeId ? { routeId } : {}),
    },
    include: {
      route: true,
      driver: { select: { id: true, name: true, phone: true } },
      vehicle: true,
      _count: { select: { reservations: true } },
    },
    orderBy: { departureTime: 'asc' },
  });

  res.json({
    success: true,
    data: trips.map((t) => ({
      ...t,
      occupancy: `${t._count.reservations}/${t.vehicle.totalSeats}`,
    })),
  });
});

router.get('/messages/:driverId', async (req, res) => {
  const { driverId } = req.params;
  const messages = getDriverMessages(driverId);
  res.json({ success: true, data: messages });
});

router.post('/messages/:driverId', async (req, res) => {
  const { driverId } = req.params;
  const { from = 'admin', text } = req.body as { from?: 'admin' | 'driver'; text?: string };
  if (!text || !text.trim()) {
    res.status(400).json({ success: false, message: 'Mesaj metni zorunludur.' });
    return;
  }

  const msg = addDriverMessage({
    driverId,
    from: from === 'driver' ? 'driver' : 'admin',
    text,
  });
  res.status(201).json({ success: true, data: msg });
});

export default router;
