import { Router, Response, Request } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { TripStatus, UserRole } from '@prisma/client';
import { enumerateSlots } from '../lib/trip-schedule-helpers';
import { validateTripResources } from '../lib/trip-resource-validation';
import { logTripAssignmentAudit } from '../lib/trip-assignment-audit';

const router = Router();

function actorLabel(req: Request, body?: { actorLabel?: string }): string {
  const h = req.headers['x-actor-label'];
  if (typeof h === 'string' && h.trim()) return h.trim().slice(0, 200);
  if (body?.actorLabel && String(body.actorLabel).trim()) {
    return String(body.actorLabel).trim().slice(0, 200);
  }
  return 'admin-panel';
}

router.get('/vehicles', async (_req, res: Response) => {
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { plateNumber: 'asc' },
  });
  res.json({ success: true, data: vehicles });
});

const SingleTripSchema = z.object({
  routeId: z.string(),
  vehicleId: z.string(),
  driverId: z.string(),
  departureTime: z.string().min(10),
  price: z.number().positive().default(120),
  status: z.nativeEnum(TripStatus).optional().default(TripStatus.SCHEDULED),
  actorLabel: z.string().max(200).optional(),
});

router.post('/trips', async (req, res: Response) => {
  try {
    const body = SingleTripSchema.parse(req.body);
    const departureTime = new Date(body.departureTime);
    if (Number.isNaN(departureTime.getTime())) {
      res.status(400).json({ success: false, message: 'Geçersiz kalkış zamanı.' });
      return;
    }

    const [route, vehicle, driver] = await Promise.all([
      prisma.route.findUnique({ where: { id: body.routeId } }),
      prisma.vehicle.findUnique({ where: { id: body.vehicleId } }),
      prisma.user.findFirst({ where: { id: body.driverId, role: UserRole.DRIVER } }),
    ]);

    if (!route || !vehicle || !driver) {
      res.status(400).json({ success: false, message: 'Güzergah, araç veya şoför bulunamadı.' });
      return;
    }

    const check = await validateTripResources({
      departureTime,
      estimatedMinutes: route.estimatedMinutes,
      driverId: body.driverId,
      vehicleId: body.vehicleId,
    });
    if (!check.ok) {
      res.status(409).json({ success: false, message: check.message, code: check.code });
      return;
    }

    const trip = await prisma.trip.create({
      data: {
        routeId: body.routeId,
        vehicleId: body.vehicleId,
        driverId: body.driverId,
        departureTime,
        price: body.price,
        status: body.status ?? TripStatus.SCHEDULED,
      },
      include: {
        route: true,
        vehicle: true,
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    await prisma.tripAssignmentAudit.create({
      data: {
        tripId: trip.id,
        actorLabel: actorLabel(req, body),
        previousDriverId: null,
        newDriverId: body.driverId,
        previousVehicleId: null,
        newVehicleId: body.vehicleId,
        previousDepartureTime: null,
        newDepartureTime: departureTime,
        note: 'Sefer oluşturuldu',
      },
    });

    res.status(201).json({ success: true, data: trip });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: 'Geçersiz veri.', details: err.errors });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

const BulkTripsSchema = z.object({
  routeId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  intervalMinutes: z.coerce.number().int().min(5).max(180).default(30),
  driverId: z.string(),
  vehicleId: z.string(),
  price: z.coerce.number().positive().default(120),
  skipIfExists: z.coerce.boolean().optional().default(true),
  actorLabel: z.string().max(200).optional(),
});

router.post('/trips/bulk', async (req, res: Response) => {
  try {
    const body = BulkTripsSchema.parse(req.body);

    const [route, vehicle, driver] = await Promise.all([
      prisma.route.findUnique({ where: { id: body.routeId } }),
      prisma.vehicle.findUnique({ where: { id: body.vehicleId } }),
      prisma.user.findFirst({ where: { id: body.driverId, role: UserRole.DRIVER } }),
    ]);

    if (!route || !vehicle || !driver) {
      res.status(400).json({ success: false, message: 'Güzergah, araç veya şoför bulunamadı.' });
      return;
    }

    const slots = enumerateSlots(body.date, body.startTime, body.endTime, body.intervalMinutes);
    const created: string[] = [];
    const skipped: string[] = [];
    const skippedConflicts: { at: string; message: string }[] = [];
    const bulkActor = actorLabel(req, body);

    for (const departureTime of slots) {
      if (body.skipIfExists) {
        const existing = await prisma.trip.findFirst({
          where: {
            routeId: body.routeId,
            departureTime: {
              gte: new Date(departureTime.getTime() - 90_000),
              lte: new Date(departureTime.getTime() + 90_000),
            },
          },
        });
        if (existing) {
          skipped.push(departureTime.toISOString());
          continue;
        }
      }

      const check = await validateTripResources({
        departureTime,
        estimatedMinutes: route.estimatedMinutes,
        driverId: body.driverId,
        vehicleId: body.vehicleId,
      });
      if (!check.ok) {
        skippedConflicts.push({ at: departureTime.toISOString(), message: check.message });
        continue;
      }

      const trip = await prisma.trip.create({
        data: {
          routeId: body.routeId,
          vehicleId: body.vehicleId,
          driverId: body.driverId,
          departureTime,
          price: body.price,
          status: TripStatus.SCHEDULED,
        },
      });
      await prisma.tripAssignmentAudit.create({
        data: {
          tripId: trip.id,
          actorLabel: bulkActor,
          previousDriverId: null,
          newDriverId: body.driverId,
          previousVehicleId: null,
          newVehicleId: body.vehicleId,
          previousDepartureTime: null,
          newDepartureTime: departureTime,
          note: 'Sefer oluşturuldu (toplu)',
        },
      });
      created.push(trip.id);
    }

    res.status(201).json({
      success: true,
      data: {
        createdCount: created.length,
        skippedCount: skipped.length,
        skippedConflictCount: skippedConflicts.length,
        createdIds: created,
        skippedAt: skipped,
        skippedConflicts,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: 'Geçersiz veri.', details: err.errors });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

const PatchTripSchema = z.object({
  driverId: z.string().optional(),
  vehicleId: z.string().optional(),
  departureTime: z.string().optional(),
  price: z.coerce.number().positive().optional(),
  status: z.nativeEnum(TripStatus).optional(),
  actorLabel: z.string().max(200).optional(),
});

router.get('/trips/:id/assignment-audit', async (req, res: Response) => {
  const audits = await prisma.tripAssignmentAudit.findMany({
    where: { tripId: req.params.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const userIds = new Set<string>();
  const vehicleIds = new Set<string>();
  for (const a of audits) {
    if (a.previousDriverId) userIds.add(a.previousDriverId);
    if (a.newDriverId) userIds.add(a.newDriverId);
    if (a.previousVehicleId) vehicleIds.add(a.previousVehicleId);
    if (a.newVehicleId) vehicleIds.add(a.newVehicleId);
  }

  const [users, vehs] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: [...userIds] } },
      select: { id: true, name: true },
    }),
    prisma.vehicle.findMany({
      where: { id: { in: [...vehicleIds] } },
      select: { id: true, plateNumber: true },
    }),
  ]);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));
  const vehMap = Object.fromEntries(vehs.map((v) => [v.id, v.plateNumber]));

  const data = audits.map((a) => ({
    ...a,
    labels: {
      previousDriverName: a.previousDriverId ? userMap[a.previousDriverId] ?? a.previousDriverId : null,
      newDriverName: a.newDriverId ? userMap[a.newDriverId] ?? a.newDriverId : null,
      previousVehiclePlate: a.previousVehicleId ? vehMap[a.previousVehicleId] ?? a.previousVehicleId : null,
      newVehiclePlate: a.newVehicleId ? vehMap[a.newVehicleId] ?? a.newVehicleId : null,
    },
  }));

  res.json({ success: true, data });
});

router.patch('/trips/:id', async (req, res: Response) => {
  try {
    const body = PatchTripSchema.parse(req.body);
    if (Object.keys(body).length === 0 || (Object.keys(body).length === 1 && 'actorLabel' in body)) {
      res.status(400).json({ success: false, message: 'Güncellenecek alan yok.' });
      return;
    }

    const trip = await prisma.trip.findUnique({
      where: { id: req.params.id },
      include: { route: true },
    });
    if (!trip) {
      res.status(404).json({ success: false, message: 'Sefer bulunamadı.' });
      return;
    }

    if (body.driverId) {
      const d = await prisma.user.findFirst({
        where: { id: body.driverId, role: UserRole.DRIVER },
      });
      if (!d) {
        res.status(400).json({ success: false, message: 'Geçersiz şoför.' });
        return;
      }
    }

    if (body.vehicleId) {
      const v = await prisma.vehicle.findUnique({ where: { id: body.vehicleId } });
      if (!v) {
        res.status(400).json({ success: false, message: 'Geçersiz araç.' });
        return;
      }
    }

    let departure: Date | undefined;
    if (body.departureTime) {
      departure = new Date(body.departureTime);
      if (Number.isNaN(departure.getTime())) {
        res.status(400).json({ success: false, message: 'Geçersiz kalkış zamanı.' });
        return;
      }
    }

    const nextDriverId = body.driverId ?? trip.driverId;
    const nextVehicleId = body.vehicleId ?? trip.vehicleId;
    const nextDeparture = departure ?? trip.departureTime;

    const assignmentChanging =
      body.driverId !== undefined ||
      body.vehicleId !== undefined ||
      body.departureTime !== undefined;

    if (assignmentChanging) {
      const check = await validateTripResources({
        departureTime: nextDeparture,
        estimatedMinutes: trip.route.estimatedMinutes,
        driverId: nextDriverId,
        vehicleId: nextVehicleId,
        excludeTripId: trip.id,
      });
      if (!check.ok) {
        res.status(409).json({ success: false, message: check.message, code: check.code });
        return;
      }
    }

    const updated = await prisma.trip.update({
      where: { id: req.params.id },
      data: {
        ...(body.driverId !== undefined ? { driverId: body.driverId } : {}),
        ...(body.vehicleId !== undefined ? { vehicleId: body.vehicleId } : {}),
        ...(departure !== undefined ? { departureTime: departure } : {}),
        ...(body.price !== undefined ? { price: body.price } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
      include: {
        route: true,
        vehicle: true,
        driver: { select: { id: true, name: true, phone: true } },
        _count: { select: { reservations: true } },
      },
    });

    if (assignmentChanging) {
      await logTripAssignmentAudit({
        tripId: trip.id,
        actorLabel: actorLabel(req, body),
        previousDriverId: trip.driverId,
        newDriverId: nextDriverId,
        previousVehicleId: trip.vehicleId,
        newVehicleId: nextVehicleId,
        previousDepartureTime: trip.departureTime,
        newDepartureTime: nextDeparture,
        note: null,
      });
    }

    res.json({
      success: true,
      data: {
        ...updated,
        occupancy: `${updated._count.reservations}/${updated.vehicle.totalSeats}`,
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

router.delete('/trips/:id', async (req, res: Response) => {
  try {
    const trip = await prisma.trip.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { reservations: true } } },
    });
    if (!trip) {
      res.status(404).json({ success: false, message: 'Sefer bulunamadı.' });
      return;
    }
    if (trip._count.reservations > 0) {
      res.status(409).json({
        success: false,
        message: 'Rezervasyonu olan sefer silinemez. Önce seferi iptal edin veya rezervasyonları taşıyın.',
      });
      return;
    }
    if (trip.status === TripStatus.IN_PROGRESS) {
      res.status(409).json({ success: false, message: 'Devam eden sefer silinemez.' });
      return;
    }
    await prisma.trip.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Sefer silindi.' });
  } catch {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

export default router;
