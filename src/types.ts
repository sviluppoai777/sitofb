// Types for the barbershop booking system

export interface Barber {
  id: string;
  name: string;
  services: string[];
  imageUrl?: string;
  unavailability?: UnavailabilityPeriod[];
  workingHours?: {
    monday?: WorkingHours;
    tuesday?: WorkingHours;
    wednesday?: WorkingHours;
    thursday?: WorkingHours;
    friday?: WorkingHours;
    saturday?: WorkingHours;
    sunday?: WorkingHours;
  };
}

export interface WorkingHours {
  start: string; // "HH:mm"
  end: string; // "HH:mm"
  breakStart?: string; // "HH:mm"
  breakEnd?: string; // "HH:mm"
}

export interface UnavailabilityPeriod {
  id: string;
  start: string; // ISO date string
  end: string; // ISO date string
  startTime?: string; // "HH:mm" for partial day unavailability
  endTime?: string; // "HH:mm" for partial day unavailability
  reason?: string;
}

export interface Service {
  id: string;
  name: string;
  duration: number; // in minutes
  price: number;
  description?: string;
}

export interface AppointmentSlot {
  time: string; // "HH:mm"
  isAvailable: boolean;
}

export interface Booking {
  id: string;
  appointmentDate: string; // "yyyy-MM-dd"
  appointmentTime: string; // "HH:mm"
  operatorId: string;
  operatorName: string;
  serviceId: string;
  serviceName: string;
  serviceDuration: number;
  userName: string;
  userEmail: string;
  userPhone: string;
  userId?: string; // Firebase Auth UID for registered users
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  source: 'web' | 'app' | 'web-admin';
  consentAccepted?: boolean;
  loyaltyConsent?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Appointment {
  id: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  time: string;
  operatorId: string;
  serviceId: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: Date;
  consentAccepted?: boolean;
  loyaltyConsent?: boolean;
  source?: string;
}

export interface User {
  id: string;
  uid: string; // Firebase Auth UID
  fullName: string;
  email: string;
  phoneNumber?: string;
  createdAt: Date;
  isBanned: boolean;
}

export interface UserWithLastAppointment extends User {
  daysSinceLastAppointment?: number;
}

export interface CustomerHistory {
  name: string;
  email: string;
  phone: string;
  bookingCount: number;
}

export type SortOrder = 'appointmentDate' | 'registrationDate';

export interface BarberDelay {
  id: string;
  barberId: string;
  barberName: string;
  date: string; // "yyyy-MM-dd"
  delayMinutes: number;
  notifySent: boolean;
  updatedAt: Date;
}

export interface SlotNotification {
  id: string;
  userId: string;
  userEmail: string;
  operatorId: string;
  notificationDate?: string; // legacy field
  notificationTime?: string; // legacy field
  appointmentDate?: string; // new field "yyyy-MM-dd"
  appointmentTime?: string; // new field "HH:mm"
  serviceId?: string;
  operatorName?: string;
  serviceName?: string;
  status: 'active' | 'pending' | 'sent' | 'canceled';
  createdAt: Date;
}

export interface UserNotification {
  id: string;
  userId?: string; // Optional for web bookings
  type: 'created' | 'updated' | 'deleted' | 'info';
  title: string;
  message: string;
  isRead: boolean;
  source: 'client' | 'server';
  dedupeKey?: string;
  createdAt: Date;
}
