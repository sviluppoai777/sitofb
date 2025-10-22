/**
 * Users Consents Service
 * Gestisce i consensi utente salvati durante la prenotazione
 * Collection: booking_consents (per utenti guest/non autenticati)
 */

import { db } from './firebase';
import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type { UserConsent } from '@/types/firestore';

// Usa booking_consents per prenotazioni guest (non richiede autenticazione)
const usersConsentsCollection = collection(db, 'booking_consents');

// Versioni documenti legali
const PRIVACY_POLICY_VERSION = 'v1.0';
const TERMS_VERSION = 'v1.0';

/**
 * Salva consensi utente quando clicca "Conferma Prenotazione"
 */
export async function saveUserConsent(params: {
  userName: string;
  userEmail: string;
  userPhone: string;
  marketingConsent: boolean;
  profilingConsent: boolean;
  privacyPolicyAccepted: boolean;
  termsAccepted: boolean;
  bookingId?: string;
  userAgent?: string;
  source?: 'web' | 'app' | 'phone';
}): Promise<string> {
  const consentData = {
    userName: params.userName,
    userEmail: params.userEmail,
    userPhone: params.userPhone,
    marketingConsent: params.marketingConsent,
    profilingConsent: params.profilingConsent,
    privacyPolicyAccepted: params.privacyPolicyAccepted,
    termsAccepted: params.termsAccepted,
    privacyPolicyVersion: PRIVACY_POLICY_VERSION,
    termsVersion: TERMS_VERSION,
    consentDate: serverTimestamp(),
    userAgent: params.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
    source: params.source || 'web',
    bookingId: params.bookingId,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(usersConsentsCollection, consentData);
  return docRef.id;
}

/**
 * Ottiene tutti i consensi di un utente per email
 */
export async function getConsentsByEmail(email: string): Promise<UserConsent[]> {
  const q = query(
    usersConsentsCollection,
    where('userEmail', '==', email),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as UserConsent[];
}

/**
 * Ottiene tutti i consensi di un utente per telefono
 */
export async function getConsentsByPhone(phone: string): Promise<UserConsent[]> {
  const q = query(
    usersConsentsCollection,
    where('userPhone', '==', phone),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as UserConsent[];
}

/**
 * Verifica se un utente ha dato consenso marketing
 */
export async function hasMarketingConsentByEmail(email: string): Promise<boolean> {
  const consents = await getConsentsByEmail(email);
  if (consents.length === 0) return false;
  
  // Prendi il consenso più recente
  const latestConsent = consents[0];
  return latestConsent.marketingConsent === true;
}

/**
 * Ottiene tutti gli utenti che hanno dato consenso marketing
 */
export async function getAllUsersWithMarketingConsent(): Promise<UserConsent[]> {
  const q = query(
    usersConsentsCollection,
    where('marketingConsent', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as UserConsent[];
}

/**
 * Ottiene tutti gli utenti che hanno dato consenso profilazione
 */
export async function getAllUsersWithProfilingConsent(): Promise<UserConsent[]> {
  const q = query(
    usersConsentsCollection,
    where('profilingConsent', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as UserConsent[];
}

/**
 * Ottiene consensi associati a una prenotazione specifica
 */
export async function getConsentsByBookingId(bookingId: string): Promise<UserConsent | null> {
  const q = query(
    usersConsentsCollection,
    where('bookingId', '==', bookingId)
  );
  
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  
  const doc = snapshot.docs[0];
  return {
    id: doc.id,
    ...doc.data(),
  } as UserConsent;
}

/**
 * Calcola statistiche consensi (per admin dashboard)
 */
export async function getConsentStatistics(): Promise<{
  total: number;
  marketing: { count: number; percentage: number };
  profiling: { count: number; percentage: number };
  privacyAccepted: { count: number; percentage: number };
}> {
  const snapshot = await getDocs(usersConsentsCollection);
  const total = snapshot.size;
  
  if (total === 0) {
    return {
      total: 0,
      marketing: { count: 0, percentage: 0 },
      profiling: { count: 0, percentage: 0 },
      privacyAccepted: { count: 0, percentage: 0 },
    };
  }
  
  let marketingCount = 0;
  let profilingCount = 0;
  let privacyCount = 0;
  
  snapshot.docs.forEach(doc => {
    const data = doc.data();
    if (data.marketingConsent) marketingCount++;
    if (data.profilingConsent) profilingCount++;
    if (data.privacyPolicyAccepted) privacyCount++;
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
    privacyAccepted: {
      count: privacyCount,
      percentage: (privacyCount / total) * 100,
    },
  };
}
