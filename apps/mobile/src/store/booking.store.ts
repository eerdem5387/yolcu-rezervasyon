import { create } from 'zustand';
import { Trip, Stop } from '@yolcu/types';

export interface LocalReservation {
  id: string;
  trip: Trip;
  seatNumber: number;
  pickupPoint: Stop;
  paymentMethod: 'cash' | 'transfer';
  createdAt: string;
}

interface BookingState {
  selectedTrip: Trip | null;
  selectedSeat: number | null;
  selectedStop: Stop | null;
  reservations: LocalReservation[];

  setTrip: (trip: Trip) => void;
  setSeat: (seat: number | null) => void;
  setStop: (stop: Stop | null) => void;
  addReservation: (reservation: LocalReservation) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  selectedTrip: null,
  selectedSeat: null,
  selectedStop: null,
  reservations: [],

  setTrip: (trip) => set({ selectedTrip: trip }),
  setSeat: (seat) => set({ selectedSeat: seat }),
  setStop: (stop) => set({ selectedStop: stop }),
  addReservation: (reservation) =>
    set((state) => ({ reservations: [reservation, ...state.reservations] })),
  resetBooking: () => set({ selectedTrip: null, selectedSeat: null, selectedStop: null }),
}));
