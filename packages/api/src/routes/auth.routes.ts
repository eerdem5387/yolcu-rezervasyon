import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { signToken } from '../lib/jwt';
import { UserRole } from '@prisma/client';
import { hashInviteToken } from '../lib/invite-token';
import { phonesMatch, normalizeTrPhone } from '../lib/phone';
import { checkRateLimit, clientIp, rateLimitKey } from '../lib/rate-limit';

const router = Router();

/** Self-serve kayıt yalnızca yolcu (şoför yalnızca admin + davet akışı). */
const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(6),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', async (req: Request, res: Response) => {
  try {
    const body = RegisterSchema.parse(req.body);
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
      res.status(400).json({ success: false, message: 'Bu e-posta veya telefon zaten kayıtlı.' });
      return;
    }
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
      data: {
        name: body.name.trim(),
        email,
        phone,
        passwordHash,
        role: UserRole.PASSENGER,
      },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });
    const token = signToken({ userId: user.id, role: user.role });
    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        },
        token,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: err.errors });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = LoginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı.' });
      return;
    }
    if (!user.passwordHash) {
      res.status(403).json({
        success: false,
        message:
          'Hesap kurulumu tamamlanmamış. Size gönderilen davet e-postasındaki bağlantı ile şifrenizi belirleyin.',
      });
      return;
    }
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı.' });
      return;
    }
    const token = signToken({ userId: user.id, role: user.role });
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        },
        token,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

// ── Şoför daveti (SMS yok): e-postadaki link + telefon eşleştirme + şifre ───────

const DriverInviteValidateSchema = z.object({
  token: z.string().min(32),
});

const DriverInviteCompleteSchema = z.object({
  token: z.string().min(32),
  phone: z.string().min(10),
  password: z.string().min(10).max(128),
});

const DRIVER_INVITE_GENERIC =
  'Bilgiler doğrulanamadı. Davet süresi dolmuş, bağlantı kullanılmış olabilir veya telefon numarası kayıtlı numara ile eşleşmiyor.';

router.post('/driver-invite/validate', async (req: Request, res: Response) => {
  const ip = clientIp(req);
  const limited = checkRateLimit(rateLimitKey(ip, 'driver-invite-validate'), 60, 15 * 60 * 1000);
  if (!limited.ok) {
    res.status(429).json({ success: false, message: 'Çok fazla istek. Lütfen bir süre sonra deneyin.' });
    return;
  }

  try {
    const { token } = DriverInviteValidateSchema.parse(req.body);
    const tokenHash = hashInviteToken(token);
    const invite = await prisma.driverInvite.findUnique({
      where: { tokenHash },
    });
    const valid = Boolean(invite && !invite.usedAt && invite.expiresAt > new Date());
    res.json({ success: true, data: { valid } });
  } catch {
    res.status(400).json({ success: false, message: 'Geçersiz istek.' });
  }
});

router.post('/driver-invite/complete', async (req: Request, res: Response) => {
  const ip = clientIp(req);
  const limited = checkRateLimit(rateLimitKey(ip, 'driver-invite-complete'), 20, 15 * 60 * 1000);
  if (!limited.ok) {
    res.status(429).json({ success: false, message: 'Çok fazla deneme. Lütfen bir süre sonra tekrar deneyin.' });
    return;
  }

  try {
    const body = DriverInviteCompleteSchema.parse(req.body);
    const tokenHash = hashInviteToken(body.token);
    const invite = await prisma.driverInvite.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!invite || invite.usedAt || invite.expiresAt <= new Date()) {
      res.status(400).json({ success: false, message: DRIVER_INVITE_GENERIC });
      return;
    }

    if (invite.user.role !== UserRole.DRIVER) {
      res.status(400).json({ success: false, message: DRIVER_INVITE_GENERIC });
      return;
    }

    if (invite.user.passwordHash) {
      res.status(400).json({
        success: false,
        message: 'Bu hesap zaten kurulmuş. Mobil uygulamadan e-posta ve şifre ile giriş yapabilirsiniz.',
      });
      return;
    }

    if (!phonesMatch(body.phone, invite.user.phone)) {
      await bcrypt.hash('timing-mitigation', 12);
      res.status(400).json({ success: false, message: DRIVER_INVITE_GENERIC });
      return;
    }

    const passwordHash = await bcrypt.hash(body.password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: invite.userId },
        data: { passwordHash },
      }),
      prisma.driverInvite.update({
        where: { id: invite.id },
        data: { usedAt: new Date() },
      }),
    ]);

    res.json({
      success: true,
      message: 'Şifreniz kaydedildi. Mobil uygulamada “Şoför girişi” bölümünden e-posta ve şifre ile giriş yapın.',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ success: false, message: 'Şifre en az 10 karakter olmalıdır.' });
      return;
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
});

export default router;
