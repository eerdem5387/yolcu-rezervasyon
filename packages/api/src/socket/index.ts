import { Server, Socket } from 'socket.io';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../lib/jwt';

interface AuthSocket extends Socket {
  userId?: string;
  role?: string;
}

export function initSocket(io: Server) {
  // ── Auth middleware ──────────────────────────────────────────────────────
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = verifyToken(token);
      socket.userId = payload.userId;
      socket.role = payload.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    console.log(`[Socket] Connected: ${socket.userId} (${socket.role})`);

    // ── Join trip room ─────────────────────────────────────────────────────
    socket.on('join:trip', (tripId: string) => {
      socket.join(`trip:${tripId}`);
      console.log(`[Socket] ${socket.userId} joined trip:${tripId}`);
    });

    // ── Driver: GPS location update ────────────────────────────────────────
    socket.on(
      'driver:location_update',
      async (data: { tripId: string; latitude: number; longitude: number; heading: number; speed: number }) => {
        if (socket.role !== 'DRIVER') return;

        // Upsert to DB (so admin panel can reload latest position)
        await prisma.driverLocation.upsert({
          where: { tripId: data.tripId },
          create: { ...data },
          update: { latitude: data.latitude, longitude: data.longitude, heading: data.heading, speed: data.speed },
        });

        // Broadcast to all passengers in this trip's room
        socket.to(`trip:${data.tripId}`).emit('trip:driver_location', data);

        // Broadcast to admin room
        io.to('admin').emit('fleet:location_update', { ...data, driverId: socket.userId });
      }
    );

    // ── Driver: passenger picked up ────────────────────────────────────────
    socket.on(
      'driver:passenger_picked_up',
      async (data: { reservationId: string; tripId: string }) => {
        if (socket.role !== 'DRIVER') return;

        await prisma.reservation.update({
          where: { id: data.reservationId },
          data: { status: 'ONBOARD' },
        });

        // Notify the passenger
        io.to(`trip:${data.tripId}`).emit('trip:passenger_status_updated', {
          reservationId: data.reservationId,
          status: 'ONBOARD',
        });
      }
    );

    // ── Driver: passenger no-show ──────────────────────────────────────────
    socket.on(
      'driver:passenger_no_show',
      async (data: { reservationId: string; tripId: string }) => {
        if (socket.role !== 'DRIVER') return;

        await prisma.reservation.update({
          where: { id: data.reservationId },
          data: { status: 'MISSED' },
        });

        io.to(`trip:${data.tripId}`).emit('trip:passenger_status_updated', {
          reservationId: data.reservationId,
          status: 'MISSED',
        });
      }
    );

    // ── Admin: join fleet monitor room ─────────────────────────────────────
    socket.on('admin:join_fleet', () => {
      if (socket.role !== 'ADMIN') return;
      socket.join('admin');
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.userId}`);
    });
  });
}
