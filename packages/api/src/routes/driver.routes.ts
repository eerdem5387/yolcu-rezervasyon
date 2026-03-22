import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { TripStatus } from '@prisma/client';
import { getDriverMessages, addDriverMessage } from '../lib/driver-messages';

const router = Router();

router.use(authenticate);
router.use(requireRole('DRIVER'));

/** Aktif veya en yakın planlı sefer + yolcu listesi (sıradaki biniş için sıralı). */
router.get('/dashboard', async (req: AuthRequest, res: Response) => {
  const driverId = req.user!.userId;

  const inProgress = await prisma.trip.findFirst({
    where: { driverId, status: TripStatus.IN_PROGRESS },
    include: {
      route: { include: { stops: { orderBy: { order: 'asc' } } } },
      vehicle: true,
      driver: { select: { id: true, name: true, phone: true, email: true } },
      reservations: {
        include: {
          passenger: { select: { id: true, name: true, phone: true, email: true } },
          pickupPoint: true,
        },
      },
      location: true,
    },
  });

  const trip =
    inProgress ??
    (await prisma.trip.findFirst({
      where: { driverId, status: TripStatus.SCHEDULED },
      orderBy: { departureTime: 'asc' },
      include: {
        route: { include: { stops: { orderBy: { order: 'asc' } } } },
        vehicle: true,
        driver: { select: { id: true, name: true, phone: true, email: true } },
        reservations: {
          include: {
            passenger: { select: { id: true, name: true, phone: true, email: true } },
            pickupPoint: true,
          },
        },
        location: true,
      },
    }));

  if (!trip) {
    res.json({
      success: true,
      data: {
        trip: null,
        nextReservation: null,
        pendingReservations: [],
        occupancy: null,
      },
    });
    return;
  }

  const pending = trip.reservations
    .filter((r) => r.status === 'PENDING')
    .sort((a, b) => {
      const oa = a.pickupPoint?.order ?? 999;
      const ob = b.pickupPoint?.order ?? 999;
      if (oa !== ob) return oa - ob;
      return a.seatNumber - b.seatNumber;
    });

  const totalSeats = trip.vehicle.totalSeats;
  const sold = trip.reservations.filter((r) => r.status !== 'CANCELLED').length;
  const onboard = trip.reservations.filter((r) => r.status === 'ONBOARD').length;

  const tripJson = JSON.parse(JSON.stringify(trip)) as Record<string, unknown>;

  res.json({
    success: true,
    data: {
      trip: {
        ...tripJson,
        occupancyLabel: `${sold}/${totalSeats}`,
        onboardCount: onboard,
        pendingCount: pending.length,
      },
      nextReservation: pending[0] ? JSON.parse(JSON.stringify(pending[0])) : null,
      pendingReservations: JSON.parse(JSON.stringify(pending)),
    },
  });
});

const TripStatusBody = z.object({
  status: z.nativeEnum(TripStatus),
});

/** Yalnızca kendi seferinin durumunu günceller (ör. planlı → devam ediyor). */
router.patch('/trips/:tripId/status', async (req: AuthRequest, res: Response) => {
  try {
    const { status } = TripStatusBody.parse(req.body);
    const tripId = req.params.tripId;

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, driverId: req.user!.userId },
    });

    if (!trip) {
      res.status(404).json({ success: false, message: 'Sefer bulunamadı veya size ait değil.' });
      return;
    }

    const updated = await prisma.trip.update({
      where: { id: tripId },
      data: { status },
      include: {
        route: { include: { stops: { orderBy: { order: 'asc' } } } },
        vehicle: true,
      },
    });

    res.json({
      success: true,
      data: { ...updated, departureTime: updated.departureTime.toISOString() },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: 'Geçersiz durum.' });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

router.get('/messages', async (req: AuthRequest, res: Response) => {
  const messages = getDriverMessages(req.user!.userId);
  res.json({ success: true, data: messages });
});

router.post('/messages', async (req: AuthRequest, res: Response) => {
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ success: false, message: 'Mesaj metni zorunludur.' });
    return;
  }
  const msg = addDriverMessage({ driverId: req.user!.userId, from: 'driver', text });
  res.status(201).json({ success: true, data: msg });
});

export default router;
