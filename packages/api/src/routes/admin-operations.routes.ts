import { Router, Response } from 'express';
import { z } from 'zod';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';

const router = Router();

const BlockSchema = z
  .object({
    driverId: z.string().optional(),
    vehicleId: z.string().optional(),
    startAt: z.string().min(10),
    endAt: z.string().min(10),
    reason: z.string().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    const hasDriver = Boolean(data.driverId);
    const hasVehicle = Boolean(data.vehicleId);
    if (hasDriver === hasVehicle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Tam olarak biri seçilmeli: şoför VEYA araç.',
      });
    }
  });

router.post('/operational-unavailability', async (req, res: Response) => {
  try {
    const body = BlockSchema.parse(req.body);
    const startAt = new Date(body.startAt);
    const endAt = new Date(body.endAt);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      res.status(400).json({ success: false, message: 'Geçersiz tarih.' });
      return;
    }
    if (endAt <= startAt) {
      res.status(400).json({ success: false, message: 'Bitiş, başlangıçtan sonra olmalı.' });
      return;
    }

    if (body.driverId) {
      const u = await prisma.user.findFirst({
        where: { id: body.driverId, role: UserRole.DRIVER },
      });
      if (!u) {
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

    const row = await prisma.operationalUnavailability.create({
      data: {
        driverId: body.driverId ?? null,
        vehicleId: body.vehicleId ?? null,
        startAt,
        endAt,
        reason: body.reason?.trim() || null,
      },
      include: {
        driver: { select: { id: true, name: true } },
        vehicle: { select: { id: true, plateNumber: true } },
      },
    });

    res.status(201).json({ success: true, data: row });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: err.errors[0]?.message ?? 'Geçersiz veri.',
      });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

router.get('/operational-unavailability', async (req, res: Response) => {
  const { from, to, driverId, vehicleId } = req.query as Record<string, string | undefined>;

  const where: Prisma.OperationalUnavailabilityWhereInput = {};

  if (driverId) where.driverId = driverId;
  if (vehicleId) where.vehicleId = vehicleId;

  if (from && to) {
    const f = new Date(from);
    const t = new Date(to);
    if (!Number.isNaN(f.getTime()) && !Number.isNaN(t.getTime())) {
      where.AND = [{ startAt: { lt: t } }, { endAt: { gt: f } }];
    }
  }

  const rows = await prisma.operationalUnavailability.findMany({
    where,
    orderBy: { startAt: 'asc' },
    include: {
      driver: { select: { id: true, name: true } },
      vehicle: { select: { id: true, plateNumber: true } },
    },
    take: 500,
  });

  res.json({ success: true, data: rows });
});

router.delete('/operational-unavailability/:id', async (req, res: Response) => {
  try {
    await prisma.operationalUnavailability.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Blok silindi.' });
  } catch {
    res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
  }
});

export default router;
