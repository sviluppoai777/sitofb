/**
 * Booking Consents Management
 * 
 * Gestisce i consensi raccolti durante la prenotazione per utenti GUEST (non autenticati).
 * Salva i consensi in una collection separata `booking_consents`.
 */

import { db } from './firebase';
import { collection, addDoc, doc, getDoc, getDocs, query, where, orderBy, serverTimestamp } from 'firebase/firestore';
import type { BookingConsent } from '@/types/firestore';

// Versioni correnti dei documenti legali
const PRIVACY_POLICY_VERSION = 'v1.0';
const TERMS_VERSION = 'v1.0';

const bookingConsentsCollection = collection(db, 'booking_consents');

/**
 * Interfaccia per salvare i consensi durante la prenotazione
 */
export interface SaveBookingConsentInput {
  // Dati utente (dal form)
  userName: string;
  userEmail: string;
  userPhone: string;
  
  // Consensi
  marketingConsent: boolean;
  profilingConsent: boolean;
  privacyPolicyAccepted: boolean;
  termsAccepted: boolean;
  
  // Opzionali
  bookingId?: string; // ID prenotazione (se già creata)
  ipAddress?: string;
  userAgent?: string;
  source?: 'web' | 'app';
}

/**
 * Salva i consensi di una prenotazione
 * Chiamare questa funzione DOPO aver creato la prenotazione
 */
export async function saveBookingConsent(input: SaveBookingConsentInput): Promise<string> {
  const {
    userName,
    userEmail,
    userPhone,
    marketingConsent,
    profilingConsent,
    privacyPolicyAccepted,
    termsAccepted,
    bookingId,
    ipAddress,
    userAgent,
    source = 'web',
  } = input;
  
  const now = serverTimestamp();
  
  const consentData = {
    userName,
    userEmail,
    userPhone,
    bookingId: bookingId || null,
    marketingConsent,
    profilingConsent,
    privacyPolicyAccepted,
    termsAccepted,
    privacyPolicyVersion: PRIVACY_POLICY_VERSION,
    termsVersion: TERMS_VERSION,
    consentDate: now,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
    source,
    createdAt: now,
  };
  
  const docRef = await addDoc(bookingConsentsCollection, consentData);
  return docRef.id;
}

/**
 * Ottiene i consensi associati a una prenotazione
 */
export async function getConsentsByBookingId(bookingId: string): Promise<BookingConsent | null> {
  const q = query(
    bookingConsentsCollection,
    where('bookingId', '==', bookingId)
  );
  
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) {
    return null;
  }
  
  const doc = snapshot.docs[0];
  return {
    id: doc.id,
    ...doc.data(),
  } as BookingConsent;
}

/**
 * Ottiene tutti i consensi di un utente tramite email
 */
export async function getConsentsByEmail(email: string): Promise<BookingConsent[]> {
  const q = query(
    bookingConsentsCollection,
    where('userEmail', '==', email),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) {
    return [];
  }
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as BookingConsent));
}

/**
 * Ottiene tutti i consensi di un utente tramite telefono
 */
export async function getConsentsByPhone(phone: string): Promise<BookingConsent[]> {
  const q = query(
    bookingConsentsCollection,
    where('userPhone', '==', phone),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) {
    return [];
  }
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as BookingConsent));
}

/**
 * Verifica se un utente (tramite email) ha dato il consenso marketing
 */
export async function hasMarketingConsentByEmail(email: string): Promise<boolean> {
  const consents = await getConsentsByEmail(email);
  
  if (consents.length === 0) {
    return false;
  }
  
  // Prendi il consenso più recente
  const latestConsent = consents[0];
  return latestConsent.marketingConsent;
}

/**
 * Verifica se un utente (tramite email) ha dato il consenso profilazione
 */
export async function hasProfilingConsentByEmail(email: string): Promise<boolean> {
  const consents = await getConsentsByEmail(email);
  
  if (consents.length === 0) {
    return false;
  }
  
  // Prendi il consenso più recente
  const latestConsent = consents[0];
  return latestConsent.profilingConsent;
}

/**
 * Ottiene tutti gli utenti che hanno dato consenso marketing
 * (per admin - per inviare email marketing)
 */
export async function getAllUsersWithMarketingConsent(): Promise<BookingConsent[]> {
  const q = query(
    bookingConsentsCollection,
    where('marketingConsent', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as BookingConsent));
}

/**
 * Ottiene tutti gli utenti che hanno dato consenso profilazione
 * (per admin - per analytics)
 */
export async function getAllUsersWithProfilingConsent(): Promise<BookingConsent[]> {
  const q = query(
    bookingConsentsCollection,
    where('profilingConsent', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as BookingConsent));
}

/**
 * Calcola statistiche consensi
 */
export async function getConsentStatistics() {
  const snapshot = await getDocs(bookingConsentsCollection);
  const total = snapshot.size;
  
  if (total === 0) {
    return {
      total: 0,
      marketing: { count: 0, percentage: 0 },
      profiling: { count: 0, percentage: 0 },
      privacy: { count: 0, percentage: 0 },
      terms: { count: 0, percentage: 0 },
    };
  }
  
  let marketingCount = 0;
  let profilingCount = 0;
  let privacyCount = 0;
  let termsCount = 0;
  
  snapshot.docs.forEach(doc => {
    const data = doc.data() as BookingConsent;
    if (data.marketingConsent) marketingCount++;
    if (data.profilingConsent) profilingCount++;
    if (data.privacyPolicyAccepted) privacyCount++;
    if (data.termsAccepted) termsCount++;
  });
  
  return {
    total,
    marketing: {
      count: marketingCount,
      percentage: (marketingCount / total) * 100,
    },
    profiling: {
      count: profilingCount,
      percentage: (profilingCount / total) * 100,
    },
    privacy: {
      count: privacyCount,
      percentage: (privacyCount / total) * 100,
    },
    terms: {
      count: termsCount,
      percentage: (termsCount / total) * 100,
    },
  };
}
