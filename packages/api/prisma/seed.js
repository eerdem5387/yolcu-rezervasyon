"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Seeding database...');
    // ── Admin ──────────────────────────────────────────────────────────────────
    const admin = await prisma.user.upsert({
        where: { email: 'admin@yolcu.com' },
        update: {},
        create: {
            name: 'Admin',
            email: 'admin@yolcu.com',
            phone: '+905550000000',
            passwordHash: await bcryptjs_1.default.hash('admin123', 10),
            role: client_1.UserRole.ADMIN,
        },
    });
    // ── Driver ─────────────────────────────────────────────────────────────────
    const driver = await prisma.user.upsert({
        where: { email: 'sofor@yolcu.com' },
        update: {},
        create: {
            name: 'Ahmet Şoför',
            email: 'sofor@yolcu.com',
            phone: '+905551111111',
            passwordHash: await bcryptjs_1.default.hash('sofor123', 10),
            role: client_1.UserRole.DRIVER,
        },
    });
    // ── Passenger ──────────────────────────────────────────────────────────────
    const passenger = await prisma.user.upsert({
        where: { email: 'yolcu@yolcu.com' },
        update: {},
        create: {
            name: 'Mehmet Yolcu',
            email: 'yolcu@yolcu.com',
            phone: '+905552222222',
            passwordHash: await bcryptjs_1.default.hash('yolcu123', 10),
            role: client_1.UserRole.PASSENGER,
        },
    });
    // ── Route: Trabzon → Rize ──────────────────────────────────────────────────
    const route = await prisma.route.upsert({
        where: { startCity_endCity: { startCity: 'Trabzon', endCity: 'Rize' } },
        update: {},
        create: {
            startCity: 'Trabzon',
            endCity: 'Rize',
            distanceKm: 75,
            estimatedMinutes: 90,
            stops: {
                create: [
                    { name: 'Trabzon Merkez', latitude: 41.0015, longitude: 39.7178, order: 0 },
                    { name: 'Yomra', latitude: 40.9734, longitude: 39.8598, order: 1 },
                    { name: 'Araklı', latitude: 40.9414, longitude: 40.0386, order: 2 },
                    { name: 'Sürmene', latitude: 40.9112, longitude: 40.1162, order: 3 },
                    { name: 'Of', latitude: 40.9628, longitude: 40.2643, order: 4 },
                    { name: 'Çayeli', latitude: 41.0859, longitude: 40.7223, order: 5 },
                    { name: 'Rize Merkez', latitude: 41.0201, longitude: 40.5234, order: 6 },
                ],
            },
        },
        include: { stops: true },
    });
    // ── Vehicles ───────────────────────────────────────────────────────────────
    const sprinter = await prisma.vehicle.upsert({
        where: { plateNumber: '61 ABC 001' },
        update: {},
        create: {
            plateNumber: '61 ABC 001',
            type: client_1.VehicleType.SPRINTER_15,
            totalSeats: 15,
        },
    });
    const bus = await prisma.vehicle.upsert({
        where: { plateNumber: '61 XYZ 002' },
        update: {},
        create: {
            plateNumber: '61 XYZ 002',
            type: client_1.VehicleType.BUS_40,
            totalSeats: 40,
        },
    });
    // ── Sample Trip ────────────────────────────────────────────────────────────
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    const trip = await prisma.trip.create({
        data: {
            routeId: route.id,
            vehicleId: sprinter.id,
            driverId: driver.id,
            departureTime: tomorrow,
            status: client_1.TripStatus.SCHEDULED,
            price: 120,
        },
    });
    // ── Sample Reservation ─────────────────────────────────────────────────────
    const firstStop = route.stops.find((s) => s.order === 0);
    await prisma.reservation.create({
        data: {
            tripId: trip.id,
            userId: passenger.id,
            seatNumber: 3,
            pickupPointId: firstStop.id,
            totalPrice: 120,
            qrCode: `QR-${trip.id}-SEAT3`,
        },
    });
    console.log('✅ Seed complete.');
    console.log(`  Admin   → admin@yolcu.com / admin123`);
    console.log(`  Driver  → sofor@yolcu.com / sofor123`);
    console.log(`  Yolcu   → yolcu@yolcu.com / yolcu123`);
    console.log(`  Route   → ${route.startCity} → ${route.endCity} (${route.stops.length} stops)`);
    console.log(`  Trip    → ${tomorrow.toISOString()} — Seat 3 reserved`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map