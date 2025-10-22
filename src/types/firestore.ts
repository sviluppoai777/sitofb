// types/firestore.ts
import type { Timestamp } from 'firebase/firestore';

// Represents a user document in the `users` collection in Firestore
export interface User {
  id: string; // Document ID from Firestore, which is the uid
  uid: string; // User ID from Firebase Auth
  fullName: string;
  email: string;
  phoneNumber?: string;
  createdAt?: Timestamp;
  isBanned?: boolean; // Admin can mark a user as banned
  
  // Consensi utente (salvati durante registrazione/prenotazione)
  consents?: {
    // Consenso marketing e comunicazioni
    marketingConsent?: boolean;
    marketingConsentDate?: Timestamp;
    
    // Consenso profilazione
    profilingConsent?: boolean;
    profilingConsentDate?: Timestamp;
    
    // Privacy policy (obbligatorio)
    privacyPolicyAccepted: boolean;
    privacyPolicyAcceptedDate: Timestamp;
    privacyPolicyVersion?: string; // e.g., "v1.0"
    
    // Terms and conditions (obbligatorio)
    termsAccepted?: boolean;
    termsAcceptedDate?: Timestamp;
    termsVersion?: string; // e.g., "v1.0"
    
    // Metadata
    lastUpdated?: Timestamp;
    ipAddress?: string; // Per audit trail
    userAgent?: string; // Browser/device info
  };
}

// Represents a booking document in the `bookings` collection in Firestore
export interface Booking {
  id: string; // Document ID
  appointmentDate: string; // "YYYY-MM-DD"
  appointmentTime: string; // "HH:MM"
  createdAt: any; // Firestore Timestamp
  operatorId: string;
  operatorName: string;
  serviceDuration: number;
  serviceId: string;
  serviceName: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  updatedAt: any; // Firestore Timestamp
  userEmail: string;
  userId?: string; // Optional: only present for registered/logged-in users
  userName: string;
  userPhone?: string;
  source?: 'web' | 'app' | string; // To distinguish booking origin
  
  // ⚠️ NUOVO: Campi per sistema multi-slot (servizi 60+ minuti)
  startTime?: string; // Slot iniziale (es. "17:00" per entrambi i documenti)
  isPrimary?: boolean; // true solo per il primo slot (prenotazione reale)
  isPlaceholder?: boolean; // true per slot secondari (placeholder)
  linkedToUserId?: string; // Solo placeholder: userId reale della prenotazione
  linkedToSlot?: string; // Solo placeholder: slot primario collegato
  slotIndex?: number; // 0, 1, 2... (indice dello slot nella sequenza)
}

// Cookie preferences stored in database
export interface CookiePreferences {
  necessary: boolean; // always true
  analytics: boolean;
  marketing: boolean;
}

// User consent document in `users_consents` collection
// Salvato quando l'utente clicca "Conferma Prenotazione"
export interface UserConsent {
  id: string; // Document ID (auto-generated)
  
  // Dati utente (da form prenotazione)
  userName: string; // Nome completo
  userEmail: string; // Email
  userPhone: string; // Numero di telefono
  
  // Consensi
  marketingConsent: boolean; // Consenso marketing e comunicazioni
  profilingConsent: boolean; // Consenso profilazione
  privacyPolicyAccepted: boolean; // Privacy policy (obbligatorio)
  termsAccepted: boolean; // Termini e condizioni
  
  // Versioni documenti legali
  privacyPolicyVersion: string; // e.g., "v1.0"
  termsVersion: string; // e.g., "v1.0"
  
  // Metadata
  consentDate: Timestamp; // Data consenso
  ipAddress?: string; // IP address (opzionale)
  userAgent?: string; // Browser/device info
  source: 'web' | 'app' | 'phone'; // Origine consenso
  
  // Optional: collegamento alla prenotazione
  bookingId?: string;
  
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

// User behavior tracking in `user_behaviors` collection
export interface UserBehavior {
  id: string; // Document ID (auto-generated)
  sessionId: string; // Session identifier
  userId?: string; // Optional: if user is authenticated
  
  // User data (instead of just userId)
  userName?: string; // Nome completo
  userEmail?: string; // Email
  userPhone?: string; // Numero di telefono
  
  // Event details
  eventType: 'page_view' | 'button_click' | 'form_submit' | 'booking_attempt' | 'booking_success' | 'booking_cancel' | 'cookie_change' | 'custom';
  eventName: string; // Descriptive name (e.g., "view_services_page", "click_book_button")
  eventData?: Record<string, any>; // Additional event-specific data
  
  // Page context
  pagePath?: string; // Current page URL path
  pageTitle?: string; // Page title
  referrer?: string; // Previous page
  
  // Metadata
  timestamp: Timestamp;
  userAgent?: string;
  ipAddress?: string;
}

// Aggregated privacy analytics (computed by admin or Cloud Function)
export interface PrivacyAnalytics {
  totalConsents: number;
  cookieAcceptance: {
    necessary: number; // always 100%
    analytics: number;
    analyticsPercentage: number;
    marketing: number;
    marketingPercentage: number;
  };
  termsAcceptance: {
    accepted: number;
    acceptedPercentage: number;
    notAccepted: number;
  };
  consentsByDate: Record<string, number>; // Date -> count
  lastUpdated: Timestamp;
}

// Booking consents - Consensi raccolti durante la prenotazione (per utenti guest)
export interface BookingConsent {
  id: string; // Document ID (auto-generated)
  
  // Dati utente (da form prenotazione)
  userName: string;
  userEmail: string;
  userPhone: string;
  
  // Riferimento alla prenotazione
  bookingId?: string; // ID della prenotazione associata
  
  // Consensi
  marketingConsent: boolean; // Consenso marketing e comunicazioni
  profilingConsent: boolean; // Consenso profilazione
  privacyPolicyAccepted: boolean; // Privacy policy (obbligatorio)
  termsAccepted: boolean; // Terms & Conditions
  
  // Versioni documenti legali
  privacyPolicyVersion: string; // e.g., "v1.0"
  termsVersion: string; // e.g., "v1.0"
  
  // Metadata
  consentDate: Timestamp; // Data consenso
  ipAddress?: string; // IP address per audit trail
  userAgent?: string; // Browser/device info
  source: 'web' | 'app'; // Origine prenotazione
  
  createdAt: Timestamp;
}


