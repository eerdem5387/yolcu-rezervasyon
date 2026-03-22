import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /trips?startCity=Trabzon&endCity=Rize&date=2024-06-01
router.get('/', async (req: AuthRequest, res: Response) => {
  const { startCity, endCity, date } = req.query as Record<string, string>;

  if (!startCity || !endCity || !date) {
    res.status(400).json({ success: false, message: 'startCity, endCity ve date zorunludur.' });
    return;
  }

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const trips = await prisma.trip.findMany({
    where: {
      route: { startCity, endCity },
      departureTime: { gte: dayStart, lte: dayEnd },
      status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
    },
    include: {
      route: { include: { stops: { orderBy: { order: 'asc' } } } },
      vehicle: true,
      driver: { select: { id: true, name: true, phone: true } },
      _count: { select: { reservations: true } },
    },
    orderBy: { departureTime: 'asc' },
  });

  const tripsWithAvailability = trips.map((trip) => ({
    ...trip,
    availableSeats: trip.vehicle.totalSeats - trip._count.reservations,
  }));

  res.json({ success: true, data: tripsWithAvailability });
});

// GET /trips/:id — single trip detail with route stops
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.id },
    include: {
      route: { include: { stops: { orderBy: { order: 'asc' } } } },
      vehicle: true,
      driver: { select: { id: true, name: true, phone: true } },
      _count: { select: { reservations: true } },
    },
  });

  if (!trip) {
    res.status(404).json({ success: false, message: 'Sefer bulunamadı.' });
    return;
  }

  res.json({
    success: true,
    data: {
      ...trip,
      availableSeats: trip.vehicle.totalSeats - trip._count.reservations,
    },
  });
});

// GET /trips/:id/seats — returns seat map for a specific trip
router.get('/:id/seats', async (req: AuthRequest, res: Response) => {
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.id },
    include: {
      vehicle: true,
      reservations: { select: { seatNumber: true, status: true, passenger: { select: { name: true } } } },
    },
  });

  if (!trip) {
    res.status(404).json({ success: false, message: 'Sefer bulunamadı.' });
    return;
  }

  const reservedMap = new Map(trip.reservations.map((r) => [r.seatNumber, r]));
  const seats = Array.from({ length: trip.vehicle.totalSeats }, (_, i) => {
    const seatNumber = i + 1;
    const reservation = reservedMap.get(seatNumber);
    return {
      number: seatNumber,
      status: reservation
        ? reservation.status === 'ONBOARD'
          ? 'occupied'
          : 'reserved'
        : 'available',
      passengerName: reservation?.passenger?.name ?? null,
    };
  });

  res.json({
    success: true,
    data: {
      vehicleType: trip.vehicle.type,
      totalSeats: trip.vehicle.totalSeats,
      seats,
      availableCount: seats.filter((s) => s.status === 'available').length,
    },
  });
});

export default router;
