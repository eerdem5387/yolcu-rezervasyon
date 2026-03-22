/** API GET /driver/dashboard yanıtı (özet) */

export interface DriverPickupPoint {
  id: string;
  name: string;
  order: number;
  latitude: number;
  longitude: number;
}

export interface DriverPassengerBrief {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export interface DriverReservation {
  id: string;
  tripId: string;
  seatNumber: number;
  status: string;
  passenger: DriverPassengerBrief;
  pickupPoint: DriverPickupPoint;
}

export interface DriverTripPayload {
  id: string;
  departureTime: string;
  status: string;
  price: number;
  routeId: string;
  vehicleId: string;
  driverId: string;
  occupancyLabel: string;
  onboardCount: number;
  pendingCount: number;
  route: {
    id: string;
    startCity: string;
    endCity: string;
    estimatedMinutes: number;
    stops: DriverPickupPoint[];
  };
  vehicle: {
    id: string;
    plateNumber: string;
    type: string;
    totalSeats: number;
  };
  reservations: DriverReservation[];
}

export interface DriverDashboardPayload {
  trip: DriverTripPayload | null;
  nextReservation: DriverReservation | null;
  pendingReservations: DriverReservation[];
}
