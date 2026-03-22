// ─── Enums ────────────────────────────────────────────────────────────────────

export enum UserRole {
  PASSENGER = 'PASSENGER',
  DRIVER = 'DRIVER',
  ADMIN = 'ADMIN',
}

export enum VehicleType {
  SPRINTER_15 = 'SPRINTER_15',
  BUS_40 = 'BUS_40',
}

export enum SeatStatus {
  AVAILABLE = 'available',
  RESERVED = 'reserved',
  SELECTED = 'selected',
  OCCUPIED = 'occupied', // driver confirmed onboard
}

export enum ReservationStatus {
  PENDING = 'pending',
  ONBOARD = 'onboard',
  MISSED = 'missed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum TripStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

// ─── Stop ─────────────────────────────────────────────────────────────────────

export interface Stop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  order: number;
  routeId: string;
}

// ─── Route ────────────────────────────────────────────────────────────────────

export interface Route {
  id: string;
  startCity: string;
  endCity: string;
  distanceKm: number;
  estimatedMinutes: number;
  stops: Stop[];
  isActive: boolean;
}

// ─── Vehicle ──────────────────────────────────────────────────────────────────

export interface Vehicle {
  id: string;
  plateNumber: string;
  type: VehicleType;
  totalSeats: number;
  isActive: boolean;
}

// ─── Trip ─────────────────────────────────────────────────────────────────────

export interface Trip {
  id: string;
  routeId: string;
  route: Route;
  vehicleId: string;
  vehicle: Vehicle;
  driverId: string;
  driver: User;
  departureTime: string;
  status: TripStatus;
  availableSeats: number;
  price: number;
}

// ─── Seat ─────────────────────────────────────────────────────────────────────

export interface Seat {
  number: number;
  status: SeatStatus;
  reservationId?: string;
  passengerName?: string;
}

export interface SeatMap {
  vehicleType: VehicleType;
  seats: Seat[];
  totalSeats: number;
  availableCount: number;
}

// ─── Reservation ──────────────────────────────────────────────────────────────

export interface Reservation {
  id: string;
  tripId: string;
  trip?: Trip;
  userId: string;
  passenger?: User;
  seatNumber: number;
  pickupPointId: string;
  pickupPoint?: Stop;
  status: ReservationStatus;
  createdAt: string;
  qrCode?: string;
}

// ─── Live Tracking ────────────────────────────────────────────────────────────

export interface DriverLocation {
  driverId: string;
  tripId: string;
  latitude: number;
  longitude: number;
  heading: number;
  speed: number;
  updatedAt: string;
}

export interface NextStopInfo {
  stop: Stop;
  passengers: Array<{
    reservationId: string;
    name: string;
    seatNumber: number;
  }>;
  estimatedArrivalMinutes: number;
  distanceMeters: number;
}

// ─── Socket.io Event Payloads ─────────────────────────────────────────────────

export interface SocketEvents {
  // driver → server
  'driver:location_update': DriverLocation;
  'driver:passenger_picked_up': { reservationId: string; tripId: string };
  'driver:passenger_no_show': { reservationId: string; tripId: string };

  // server → passenger
  'trip:driver_location': DriverLocation;
  'trip:approaching_stop': { stopId: string; minutesAway: number };

  // server → driver
  'trip:passenger_confirmed_onboard': { reservationId: string };

  // server → admin
  'fleet:all_locations': DriverLocation[];
}

// ─── API Response Wrappers ────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ─── Search Params ────────────────────────────────────────────────────────────

export interface TripSearchParams {
  startCity: string;
  endCity: string;
  date: string;
  passengerCount?: number;
}

// ─── Booking Payload ──────────────────────────────────────────────────────────

export interface CreateReservationPayload {
  tripId: string;
  seatNumber: number;
  pickupPointId: string;
}
