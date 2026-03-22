import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const adminApi = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

export async function getAdminDrivers() {
  const res = await adminApi.get('/admin/drivers');
  return res.data.data;
}

export async function createAdminDriver(body: { name: string; email: string; phone: string }) {
  const res = await adminApi.post('/admin/drivers', body);
  return res.data;
}

export async function resendDriverInvite(driverId: string) {
  const res = await adminApi.post(`/admin/drivers/${driverId}/resend-invite`);
  return res.data;
}

export async function getAdminRoutes() {
  const res = await adminApi.get('/admin/routes');
  return res.data.data;
}

export async function createAdminRoute(body: {
  startCity: string;
  endCity: string;
  distanceKm: number;
  estimatedMinutes: number;
  stops: { name: string; latitude: number; longitude: number }[];
}) {
  const res = await adminApi.post('/admin/routes', body);
  return res.data;
}

export async function getAdminReservations() {
  const res = await adminApi.get('/admin/reservations');
  return res.data.data;
}

export async function getAdminScheduler(params?: {
  startDate?: string;
  endDate?: string;
  /** YYYY-MM-DD — İstanbul günü (tek gün filtresi) */
  date?: string;
  routeId?: string;
}) {
  const res = await adminApi.get('/admin/scheduler', { params: params ?? {} });
  return res.data.data;
}

export async function getAdminVehicles() {
  const res = await adminApi.get('/admin/vehicles');
  return res.data.data;
}

export async function bulkCreateAdminTrips(body: {
  routeId: string;
  date: string;
  startTime: string;
  endTime: string;
  intervalMinutes: number;
  driverId: string;
  vehicleId: string;
  price: number;
  skipIfExists: boolean;
  actorLabel?: string;
}) {
  const res = await adminApi.post('/admin/trips/bulk', body);
  return res.data;
}

export async function createAdminTrip(body: {
  routeId: string;
  vehicleId: string;
  driverId: string;
  departureTime: string;
  price?: number;
  actorLabel?: string;
}) {
  const res = await adminApi.post('/admin/trips', body);
  return res.data;
}

export async function patchAdminTrip(
  tripId: string,
  body: Partial<{
    driverId: string;
    vehicleId: string;
    departureTime: string;
    price: number;
    status: string;
    actorLabel: string;
  }>
) {
  const res = await adminApi.patch(`/admin/trips/${tripId}`, body);
  return res.data;
}

export type OperationalUnavailabilityRow = {
  id: string;
  driverId: string | null;
  vehicleId: string | null;
  startAt: string;
  endAt: string;
  reason: string | null;
  driver: { id: string; name: string } | null;
  vehicle: { id: string; plateNumber: string } | null;
};

export async function getOperationalUnavailability(params?: {
  from?: string;
  to?: string;
  driverId?: string;
  vehicleId?: string;
}) {
  const res = await adminApi.get('/admin/operational-unavailability', { params: params ?? {} });
  return res.data.data as OperationalUnavailabilityRow[];
}

export async function createOperationalUnavailability(body: {
  driverId?: string;
  vehicleId?: string;
  startAt: string;
  endAt: string;
  reason?: string;
}) {
  const res = await adminApi.post('/admin/operational-unavailability', body);
  return res.data;
}

export async function deleteOperationalUnavailability(id: string) {
  const res = await adminApi.delete(`/admin/operational-unavailability/${id}`);
  return res.data;
}

export type TripAssignmentAuditRow = {
  id: string;
  tripId: string;
  actorLabel: string;
  previousDriverId: string | null;
  newDriverId: string | null;
  previousVehicleId: string | null;
  newVehicleId: string | null;
  previousDepartureTime: string | null;
  newDepartureTime: string | null;
  note: string | null;
  createdAt: string;
  labels: {
    previousDriverName: string | null;
    newDriverName: string | null;
    previousVehiclePlate: string | null;
    newVehiclePlate: string | null;
  };
};

export async function getTripAssignmentAudit(tripId: string) {
  const res = await adminApi.get(`/admin/trips/${tripId}/assignment-audit`);
  return res.data.data as TripAssignmentAuditRow[];
}

export async function deleteAdminTrip(tripId: string) {
  const res = await adminApi.delete(`/admin/trips/${tripId}`);
  return res.data;
}

export async function getDriverMessages(driverId: string) {
  const res = await adminApi.get(`/admin/messages/${driverId}`);
  return res.data.data;
}

export async function sendDriverMessage(driverId: string, text: string) {
  const res = await adminApi.post(`/admin/messages/${driverId}`, { from: 'admin', text });
  return res.data.data;
}
