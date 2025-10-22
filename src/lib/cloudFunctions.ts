/**
 * Cloud Functions Helper
 * Provides secure access to Firebase Cloud Functions and API routes
 * Used to bypass Firestore Security Rules and prevent data exposure
 * 
 * Note: Uses local API routes for website, external Cloud Functions for mobile app
 */

const CLOUD_FUNCTIONS_BASE_URL = 'https://europe-west1-taglio-corto-pfchj.cloudfunctions.net';
const USE_LOCAL_API = false; // Use Cloud Functions from mobile app (same Firebase project)

export interface OccupiedSlot {
  time: string;
  isOwn: boolean;
}

export interface GetOccupiedSlotsRequest {
  operatorId: string;
  date: string; // formato: yyyy-MM-dd
  userId?: string;
}

export interface GetOccupiedSlotsResponse {
  occupiedSlots: OccupiedSlot[];
  date: string;
  operatorId: string;
}

export interface CheckPhoneAvailabilityRequest {
  phoneNumber: string;
}

export interface CheckPhoneAvailabilityResponse {
  available: boolean;
  phoneNumber: string;
}

/**
 * Ottiene gli slot occupati per un operatore in una specifica data
 * Usa Cloud Function per sicurezza e conformità alle Firestore Rules
 * 
 * @param request - Parametri della richiesta (operatorId, date, userId opzionale)
 * @returns Lista di slot occupati con flag isOwn per identificare i propri appuntamenti
 * @throws Error se la richiesta fallisce
 */
export async function getOccupiedSlots(
  request: GetOccupiedSlotsRequest
): Promise<GetOccupiedSlotsResponse> {
  const url = USE_LOCAL_API 
    ? '/api/slots/occupied' 
    : `${CLOUD_FUNCTIONS_BASE_URL}/getOccupiedSlots`;
    
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch occupied slots: ${response.status} ${errorText}`);
  }

  return await response.json();
}

/**
 * Verifica se un numero di telefono è disponibile per la registrazione
 * Usa Cloud Function per sicurezza e conformità alle Firestore Rules
 * 
 * @param request - Parametri della richiesta (phoneNumber)
 * @returns Oggetto con flag available e phoneNumber normalizzato
 * @throws Error se la richiesta fallisce
 */
export async function checkPhoneAvailability(
  request: CheckPhoneAvailabilityRequest
): Promise<CheckPhoneAvailabilityResponse> {
  const url = USE_LOCAL_API 
    ? '/api/phone/check' 
    : `${CLOUD_FUNCTIONS_BASE_URL}/checkPhoneAvailability`;
    
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to check phone availability: ${response.status} ${errorText}`);
  }

  return await response.json();
}

/**
 * Normalizza un numero di telefono italiano
 * Rimuove spazi e aggiunge +39 se necessario
 */
export function normalizePhoneNumber(phone: string): string {
  // Rimuovi spazi
  let normalized = phone.replace(/\s/g, '');
  
  // Aggiungi +39 se manca
  if (!normalized.startsWith('+39') && !normalized.startsWith('39')) {
    normalized = '+39' + normalized;
  } else if (normalized.startsWith('39') && !normalized.startsWith('+39')) {
    normalized = '+' + normalized;
  }
  
  return normalized;
}
