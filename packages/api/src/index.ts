import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

import authRoutes from './routes/auth.routes';
import tripsRoutes from './routes/trips.routes';
import reservationsRoutes from './routes/reservations.routes';
import adminRoutes from './routes/admin.routes';
import adminTripsRoutes from './routes/admin-trips.routes';
import adminOperationsRoutes from './routes/admin-operations.routes';
import driverRoutes from './routes/driver.routes';
import { initSocket } from './socket';

const app = express();
const httpServer = createServer(app);

// ── Socket.io setup ────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL ?? '*',
    methods: ['GET', 'POST'],
  },
});

initSocket(io);

// ── Express middleware ─────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL ?? '*' }));
app.use(express.json());

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripsRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', adminTripsRoutes);
app.use('/api/admin', adminOperationsRoutes);
app.use('/api/driver', driverRoutes);

// ── Start ──────────────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT ?? 4000);

httpServer.listen(PORT, () => {
  console.log(`🚀 API server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.io ready`);
});

export { io };
