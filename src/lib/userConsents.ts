/**
 * User Consents Management
 * 
 * Gestisce i consensi utente per:
 * - Marketing e comunicazioni
 * - Profilazione
 * - Privacy Policy (obbligatorio)
 * - Terms & Conditions (obbligatorio)
 */

import { db } from './firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import type { User } from '@/types/firestore';

// Versioni correnti dei documenti legali
const PRIVACY_POLICY_VERSION = 'v1.0';
const TERMS_VERSION = 'v1.0';

/**
 * Interfaccia per i consensi da salvare
 */
export interface UserConsentsInput {
  userId: string;
  marketingConsent?: boolean;
  profilingConsent?: boolean;
  privacyPolicyAccepted: boolean; // Obbligatorio
  termsAccepted?: boolean;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Salva i consensi dell'utente nel documento users/{userId}
 */
export async function saveUserConsents(input: UserConsentsInput): Promise<void> {
  const { userId, marketingConsent, profilingConsent, privacyPolicyAccepted, termsAccepted, ipAddress, userAgent } = input;
  
  const userRef = doc(db, 'users', userId);
  const now = serverTimestamp();
  
  const consentsData = {
    'consents.marketingConsent': marketingConsent ?? false,
    'consents.marketingConsentDate': marketingConsent ? now : null,
    
    'consents.profilingConsent': profilingConsent ?? false,
    'consents.profilingConsentDate': profilingConsent ? now : null,
    
    'consents.privacyPolicyAccepted': privacyPolicyAccepted,
    'consents.privacyPolicyAcceptedDate': now,
    'consents.privacyPolicyVersion': PRIVACY_POLICY_VERSION,
    
    'consents.termsAccepted': termsAccepted ?? false,
    'consents.termsAcceptedDate': termsAccepted ? now : null,
    'consents.termsVersion': TERMS_VERSION,
    
    'consents.lastUpdated': now,
    'consents.ipAddress': ipAddress,
    'consents.userAgent': userAgent,
  };
  
  // Verifica se il documento esiste
  const userDoc = await getDoc(userRef);
  
  if (userDoc.exists()) {
    // Aggiorna documento esistente
    await updateDoc(userRef, consentsData);
  } else {
    // Crea nuovo documento (non dovrebbe succedere, ma per sicurezza)
    await setDoc(userRef, {
      uid: userId,
      id: userId,
      consents: {
        marketingConsent: marketingConsent ?? false,
        marketingConsentDate: marketingConsent ? now : null,
        profilingConsent: profilingConsent ?? false,
        profilingConsentDate: profilingConsent ? now : null,
        privacyPolicyAccepted,
        privacyPolicyAcceptedDate: now,
        privacyPolicyVersion: PRIVACY_POLICY_VERSION,
        termsAccepted: termsAccepted ?? false,
        termsAcceptedDate: termsAccepted ? now : null,
        termsVersion: TERMS_VERSION,
        lastUpdated: now,
        ipAddress,
        userAgent,
      }
    }, { merge: true });
  }
}

/**
 * Ottiene i consensi dell'utente
 */
export async function getUserConsents(userId: string): Promise<User['consents'] | null> {
  const userRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userRef);
  
  if (!userDoc.exists()) {
    return null;
  }
  
  const userData = userDoc.data() as User;
  return userData.consents || null;
}

/**
 * Aggiorna solo il consenso marketing
 */
export async function updateMarketingConsent(userId: string, consent: boolean): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const now = serverTimestamp();
  
  await updateDoc(userRef, {
    'consents.marketingConsent': consent,
    'consents.marketingConsentDate': now,
    'consents.lastUpdated': now,
  });
}

/**
 * Aggiorna solo il consenso profilazione
 */
export async function updateProfilingConsent(userId: string, consent: boolean): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const now = serverTimestamp();
  
  await updateDoc(userRef, {
    'consents.profilingConsent': consent,
    'consents.profilingConsentDate': now,
    'consents.lastUpdated': now,
  });
}

/**
 * Revoca tutti i consensi opzionali (mantiene solo privacy policy obbligatoria)
 */
export async function revokeOptionalConsents(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const now = serverTimestamp();
  
  await updateDoc(userRef, {
    'consents.marketingConsent': false,
    'consents.marketingConsentDate': now,
    'consents.profilingConsent': false,
    'consents.profilingConsentDate': now,
    'consents.lastUpdated': now,
  });
}

/**
 * Verifica se l'utente ha accettato la privacy policy
 */
export async function hasAcceptedPrivacyPolicy(userId: string): Promise<boolean> {
  const consents = await getUserConsents(userId);
  return consents?.privacyPolicyAccepted ?? false;
}

/**
 * Verifica se l'utente ha dato il consenso marketing
 */
export async function hasMarketingConsent(userId: string): Promise<boolean> {
  const consents = await getUserConsents(userId);
  return consents?.marketingConsent ?? false;
}

/**
 * Verifica se l'utente ha dato il consenso profilazione
 */
export async function hasProfilingConsent(userId: string): Promise<boolean> {
  const consents = await getUserConsents(userId);
  return consents?.profilingConsent ?? false;
}
