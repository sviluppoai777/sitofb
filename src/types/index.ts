import type { LucideIcon } from 'lucide-react';
export * from './firestore'; // Export firestore types
import type { User } from './firestore';

export interface UnavailabilityPeriod {
  id: string; // Unique ID for each period
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
  startTime?: string; // HH:MM, optional
  endTime?: string;   // HH:MM, optional
  reason?: string; // Optional
}


export interface WorkingHours {
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  breakStart?: string; // "HH:MM"
  breakEnd?: string; // "HH:MM"
}

export interface Barber {
  id: string;
  name: string;
  services: string[]; // Array of service IDs
  imageUrl?: string; // Optional image URL for the barber
  'data-ai-hint'?: string;
  unavailability?: UnavailabilityPeriod[];
  workingHours?: {
    [day: string]: WorkingHours; // e.g., "tuesday", "saturday"
  }
}

export interface Service {
  id: string;
  name: string;
  duration: number; // in minutes
  description?: string;
  icon?: LucideIcon | React.ElementType; // For service icon
}

export interface AppointmentSlot {
  time: string; // e.g., "10:00"
  isAvailable: boolean;
}

// This is now a simplified type for the Admin Dashboard UI
export interface Appointment {
  id: string; 
  userId?: string; // Added to identify mobile users
  customerName: string;
  customerPhone: string;
  customerEmail: string; 
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  operatorId: string;
  serviceId: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'; 
  createdAt?: Date; // Optional because it might not be set on older data
  consentAccepted: boolean;
  loyaltyConsent?: boolean;
  loyaltyPointClaimed?: boolean; // Se il punto fedeltà è stato rivendicato
  loyaltyClaimedAt?: any; // Timestamp quando è stato rivendicato
  source?: 'web' | 'app' | 'web-admin' | string; // To distinguish booking origin
}


// Represents a barber's delay for a specific day
export interface BarberDelay {
  id: string; // Composite ID like `barberId-YYYY-MM-DD`
  barberId: string;
  barberName: string;
  date: string; // "YYYY-MM-DD"
  delayMinutes: number;
  notifySent: boolean;
  updatedAt: any; // Firestore Timestamp
}

export type SortOrder = 'appointmentDate' | 'registrationDate';

export interface CustomerHistory {
  name: string;
  email: string;
  phone: string;
  bookingCount: number;
}

export interface SlotNotification {
  id: string;
  notificationDate: string; // "YYYY-MM-DD"
  notificationTime: string; // "HH:MM"
  operatorId: string;
  status: 'active' | 'sent' | 'expired';
  userEmail: string;
  userId: string;
  createdAt: any; // Firestore Timestamp
}

export interface LoyaltyPoints {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  points: number;
  totalEarned: number;
  totalRedeemed: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  lastUpdated: any; // Firestore Timestamp
  history: LoyaltyTransaction[];
}

export interface LoyaltyTransaction {
  id: string;
  type: 'earn' | 'redeem' | 'adjust' | 'qr_checkin';
  points: number;
  reason: string;
  appointmentId?: string;
  createdAt: any; // Firestore Timestamp
  createdBy?: string; // Admin user ID
  qrToken?: string; // Token QR usato
}

export interface QRCodeSession {
  token: string;
  appointmentId: string;
  userId: string;
  userName: string;
  barberId: string;
  expiresAt: any; // Firestore Timestamp
  used: boolean;
  createdAt: any; // Firestore Timestamp
}

export interface LoyaltySettings {
  pointsPerEuro: number; // Punti guadagnati per ogni euro speso
  pointsPerVisit: number; // Punti bonus per ogni visita
  redeemRate: number; // Quanti punti servono per 1 euro di sconto
  tiers: {
    bronze: { minPoints: number; multiplier: number };
    silver: { minPoints: number; multiplier: number };
    gold: { minPoints: number; multiplier: number };
    platinum: { minPoints: number; multiplier: number };
  };
}

export interface UserNotification {
    id: string;
    userId: string;
    type: 'created' | 'updated' | 'deleted' | 'reminder' | 'info';
    title: string;
    message: string;
    isRead: boolean;
    createdAt: any; // Firestore Timestamp
}

export interface UserWithLastAppointment extends User {
  daysSinceLastAppointment?: number;
}
