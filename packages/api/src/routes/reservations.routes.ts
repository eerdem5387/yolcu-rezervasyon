import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { ReservationStatus } from '@prisma/client';

const router = Router();

router.use(authenticate);

const CreateReservationSchema = z.object({
  tripId: z.string(),
  seatNumber: z.number().int().positive(),
  pickupPointId: z.string(),
});

// POST /reservations — passenger books a seat
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = CreateReservationSchema.parse(req.body);

    const trip = await prisma.trip.findUnique({
      where: { id: body.tripId },
      include: { vehicle: true },
    });

    if (!trip) {
      res.status(404).json({ success: false, message: 'Sefer bulunamadı.' });
      return;
    }

    if (body.seatNumber > trip.vehicle.totalSeats || body.seatNumber < 1) {
      res.status(400).json({ success: false, message: 'Geçersiz koltuk numarası.' });
      return;
    }

    // Check seat availability
    const existing = await prisma.reservation.findUnique({
      where: { tripId_seatNumber: { tripId: body.tripId, seatNumber: body.seatNumber } },
    });

    if (existing) {
      res.status(409).json({ success: false, message: 'Bu koltuk zaten rezerve edilmiş.' });
      return;
    }

    const reservation = await prisma.reservation.create({
      data: {
        tripId: body.tripId,
        userId: req.user!.userId,
        seatNumber: body.seatNumber,
        pickupPointId: body.pickupPointId,
        totalPrice: trip.price,
        qrCode: `QR-${body.tripId}-SEAT${body.seatNumber}-${Date.now()}`,
      },
      include: {
        trip: { include: { route: true, vehicle: true } },
        pickupPoint: true,
      },
    });

    res.status(201).json({ success: true, data: reservation });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: err.errors });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

// GET /reservations/my — passenger's own reservations
router.get('/my', async (req: AuthRequest, res: Response) => {
  const reservations = await prisma.reservation.findMany({
    where: { userId: req.user!.userId },
    include: {
      trip: {
        include: { route: true, vehicle: true, driver: { select: { name: true, phone: true } } },
      },
      pickupPoint: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: reservations });
});

// PATCH /reservations/:id/status — driver updates reservation status
router.patch(
  '/:id/status',
  requireRole('DRIVER', 'ADMIN'),
  async (req: AuthRequest, res: Response) => {
    const StatusSchema = z.object({
      status: z.nativeEnum(ReservationStatus),
    });
    try {
      const { status } = StatusSchema.parse(req.body);
      const existing = await prisma.reservation.findUnique({
        where: { id: req.params.id },
        include: { trip: true },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: 'Rezervasyon bulunamadı.' });
        return;
      }
      if (req.user!.role === 'DRIVER' && existing.trip.driverId !== req.user!.userId) {
        res.status(403).json({ success: false, message: 'Bu rezervasyonu güncelleme yetkiniz yok.' });
        return;
      }
      const reservation = await prisma.reservation.update({
        where: { id: req.params.id },
        data: { status },
      });
      res.json({ success: true, data: reservation });
    } catch {
      res.status(500).json({ success: false, message: 'Sunucu hatası.' });
    }
  }
);

export default router;
