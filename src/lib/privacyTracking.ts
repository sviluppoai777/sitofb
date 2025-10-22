/**
 * Privacy Tracking Service
 * Handles cookie consent, terms acceptance, and user behavior tracking
 * GDPR compliant - stores all privacy-related user choices
 */

import { db } from './firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  addDoc,
  limit,
} from 'firebase/firestore';
import type { PrivacyConsent, UserBehavior, PrivacyAnalytics, CookiePreferences } from '@/types/firestore';
import { format } from 'date-fns';

const privacyConsentsCollection = collection(db, 'privacy_consents');
const userBehaviorsCollection = collection(db, 'user_behaviors');

// Current versions for tracking changes over time
const COOKIE_CONSENT_VERSION = 'v1.0';
const TERMS_VERSION = 'v1.0';
const PRIVACY_POLICY_VERSION = 'v1.0';

/**
 * Generate or retrieve session ID from localStorage
 */
export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  
  let sessionId = localStorage.getItem('tc_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    localStorage.setItem('tc_session_id', sessionId);
  }
  return sessionId;
}

/**
 * Get browser user agent
 */
function getUserAgent(): string {
  if (typeof window === 'undefined') return '';
  return window.navigator.userAgent;
}

/**
 * Get current page path
 */
function getCurrentPagePath(): string {
  if (typeof window === 'undefined') return '';
  return window.location.pathname;
}

/**
 * Save or update cookie consent preferences
 */
export async function savePrivacyConsent(params: {
  cookiePreferences: CookiePreferences;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  termsAccepted?: boolean;
  privacyPolicyAccepted?: boolean;
}): Promise<void> {
  const sessionId = getOrCreateSessionId();
  const userAgent = getUserAgent();
  
  // Use sessionId as document ID for easy updates
  const consentRef = doc(privacyConsentsCollection, sessionId);
  const existingDoc = await getDoc(consentRef);
  
  const now = serverTimestamp();
  
  if (existingDoc.exists()) {
    // Update existing consent
    const updates: any = {
      cookiePreferences: params.cookiePreferences,
      cookieConsentDate: now,
      updatedAt: now,
      userAgent,
    };
    
    // Update user data if provided
    if (params.userId) updates.userId = params.userId;
    if (params.userName) updates.userName = params.userName;
    if (params.userEmail) updates.userEmail = params.userEmail;
    if (params.userPhone) updates.userPhone = params.userPhone;
    
    if (params.termsAccepted !== undefined) {
      updates.termsAccepted = params.termsAccepted;
      updates.termsAcceptedDate = now;
      updates.termsVersion = TERMS_VERSION;
    }
    
    if (params.privacyPolicyAccepted !== undefined) {
      updates.privacyPolicyAccepted = params.privacyPolicyAccepted;
      updates.privacyPolicyAcceptedDate = now;
      updates.privacyPolicyVersion = PRIVACY_POLICY_VERSION;
    }
    
    await setDoc(consentRef, updates, { merge: true });
  } else {
    // Create new consent document
    const consentData: any = {
      sessionId,
      cookiePreferences: params.cookiePreferences,
      cookieConsentDate: now,
      cookieConsentVersion: COOKIE_CONSENT_VERSION,
      userAgent,
      createdAt: now,
      updatedAt: now,
    };
    
    // Only add optional fields if they have values (Firestore doesn't accept undefined)
    if (params.userId) consentData.userId = params.userId;
    if (params.userName) consentData.userName = params.userName;
    if (params.userEmail) consentData.userEmail = params.userEmail;
    if (params.userPhone) consentData.userPhone = params.userPhone;
    
    if (params.termsAccepted !== undefined) {
      consentData.termsAccepted = params.termsAccepted;
      if (params.termsAccepted) {
        consentData.termsAcceptedDate = now;
        consentData.termsVersion = TERMS_VERSION;
      }
    }
    
    if (params.privacyPolicyAccepted !== undefined) {
      consentData.privacyPolicyAccepted = params.privacyPolicyAccepted;
      if (params.privacyPolicyAccepted) {
        consentData.privacyPolicyAcceptedDate = now;
        consentData.privacyPolicyVersion = PRIVACY_POLICY_VERSION;
      }
    }
    
    await setDoc(consentRef, consentData);
  }
}

/**
 * Get privacy consent for current session
 */
export async function getPrivacyConsent(): Promise<PrivacyConsent | null> {
  const sessionId = getOrCreateSessionId();
  if (!sessionId) return null;
  
  const consentRef = doc(privacyConsentsCollection, sessionId);
  const consentSnap = await getDoc(consentRef);
  
  if (!consentSnap.exists()) return null;
  
  return {
    id: consentSnap.id,
    ...consentSnap.data(),
  } as PrivacyConsent;
}

/**
 * Track user behavior event
 */
export async function trackUserBehavior(params: {
  eventType: UserBehavior['eventType'];
  eventName: string;
  eventData?: Record<string, any>;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
}): Promise<void> {
  const sessionId = getOrCreateSessionId();
  const userAgent = getUserAgent();
  const pagePath = getCurrentPagePath();
  
  const behaviorData: any = {
    sessionId,
    eventType: params.eventType,
    eventName: params.eventName,
    eventData: params.eventData,
    pagePath,
    pageTitle: typeof document !== 'undefined' ? document.title : undefined,
    referrer: typeof document !== 'undefined' ? document.referrer : undefined,
    timestamp: serverTimestamp(),
    userAgent,
  };
  
  // Only add user data if provided (Firestore doesn't accept undefined)
  if (params.userId) behaviorData.userId = params.userId;
  if (params.userName) behaviorData.userName = params.userName;
  if (params.userEmail) behaviorData.userEmail = params.userEmail;
  if (params.userPhone) behaviorData.userPhone = params.userPhone;
  
  await addDoc(userBehaviorsCollection, behaviorData);
}

/**
 * Track page view
 */
export async function trackPageView(
  pagePath?: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'page_view',
    eventName: `view_${pagePath || getCurrentPagePath()}`,
    eventData: { path: pagePath || getCurrentPagePath() },
    ...userData,
  });
}

/**
 * Track button click
 */
export async function trackButtonClick(
  buttonName: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'button_click',
    eventName: `click_${buttonName}`,
    eventData: { button: buttonName },
    ...userData,
  });
}

/**
 * Track form submission
 */
export async function trackFormSubmit(
  formName: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string },
  data?: Record<string, any>
): Promise<void> {
  await trackUserBehavior({
    eventType: 'form_submit',
    eventName: `submit_${formName}`,
    eventData: { form: formName, ...data },
    ...userData,
  });
}

/**
 * Track booking attempt
 */
export async function trackBookingAttempt(
  serviceId: string, 
  operatorId: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'booking_attempt',
    eventName: 'booking_attempt',
    eventData: { serviceId, operatorId },
    ...userData,
  });
}

/**
 * Track successful booking
 */
export async function trackBookingSuccess(
  bookingId: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'booking_success',
    eventName: 'booking_success',
    eventData: { bookingId },
    ...userData,
  });
}

/**
 * Track booking cancellation
 */
export async function trackBookingCancel(
  bookingId: string, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'booking_cancel',
    eventName: 'booking_cancel',
    eventData: { bookingId },
    ...userData,
  });
}

/**
 * Track cookie preference change
 */
export async function trackCookieChange(
  preferences: CookiePreferences, 
  userData?: { userId?: string; userName?: string; userEmail?: string; userPhone?: string }
): Promise<void> {
  await trackUserBehavior({
    eventType: 'cookie_change',
    eventName: 'cookie_preferences_updated',
    eventData: { preferences },
    ...userData,
  });
}

// ============================================
// ADMIN FUNCTIONS - Privacy Analytics
// ============================================

/**
 * Get all privacy consents (admin only)
 */
export async function getAllPrivacyConsents(): Promise<PrivacyConsent[]> {
  const q = query(privacyConsentsCollection, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) return [];
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as PrivacyConsent));
}

/**
 * Get privacy consents with filters (admin only)
 */
export async function getPrivacyConsentsFiltered(filters: {
  analyticsAccepted?: boolean;
  marketingAccepted?: boolean;
  termsAccepted?: boolean;
  limitCount?: number;
}): Promise<PrivacyConsent[]> {
  let q = query(privacyConsentsCollection, orderBy('createdAt', 'desc'));
  
  if (filters.limitCount) {
    q = query(q, limit(filters.limitCount));
  }
  
  const snapshot = await getDocs(q);
  if (snapshot.empty) return [];
  
  let consents = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as PrivacyConsent));
  
  // Client-side filtering for complex conditions
  if (filters.analyticsAccepted !== undefined) {
    consents = consents.filter(c => c.cookiePreferences.analytics === filters.analyticsAccepted);
  }
  
  if (filters.marketingAccepted !== undefined) {
    consents = consents.filter(c => c.cookiePreferences.marketing === filters.marketingAccepted);
  }
  
  if (filters.termsAccepted !== undefined) {
    consents = consents.filter(c => c.termsAccepted === filters.termsAccepted);
  }
  
  return consents;
}

/**
 * Get user behaviors (admin only)
 */
export async function getUserBehaviors(filters?: {
  sessionId?: string;
  userId?: string;
  eventType?: UserBehavior['eventType'];
  limitCount?: number;
}): Promise<UserBehavior[]> {
  let q = query(userBehaviorsCollection, orderBy('timestamp', 'desc'));
  
  if (filters?.sessionId) {
    q = query(userBehaviorsCollection, where('sessionId', '==', filters.sessionId), orderBy('timestamp', 'desc'));
  } else if (filters?.userId) {
    q = query(userBehaviorsCollection, where('userId', '==', filters.userId), orderBy('timestamp', 'desc'));
  } else if (filters?.eventType) {
    q = query(userBehaviorsCollection, where('eventType', '==', filters.eventType), orderBy('timestamp', 'desc'));
  }
  
  if (filters?.limitCount) {
    q = query(q, limit(filters.limitCount));
  }
  
  const snapshot = await getDocs(q);
  if (snapshot.empty) return [];
  
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as UserBehavior));
}

/**
 * Calculate privacy analytics (admin only)
 */
export async function calculatePrivacyAnalytics(): Promise<PrivacyAnalytics> {
  const allConsents = await getAllPrivacyConsents();
  
  const totalConsents = allConsents.length;
  
  // Cookie acceptance stats
  const analyticsAccepted = allConsents.filter(c => c.cookiePreferences.analytics).length;
  const marketingAccepted = allConsents.filter(c => c.cookiePreferences.marketing).length;
  
  // Terms acceptance stats
  const termsAccepted = allConsents.filter(c => c.termsAccepted === true).length;
  const termsNotAccepted = allConsents.filter(c => c.termsAccepted === false || c.termsAccepted === undefined).length;
  
  // Consents by date
  const consentsByDate: Record<string, number> = {};
  allConsents.forEach(consent => {
    if (consent.createdAt) {
      const date = consent.createdAt instanceof Timestamp 
        ? format(consent.createdAt.toDate(), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd');
      consentsByDate[date] = (consentsByDate[date] || 0) + 1;
    }
  });
  
  return {
    totalConsents,
    cookieAcceptance: {
      necessary: totalConsents, // always 100%
      analytics: analyticsAccepted,
      analyticsPercentage: totalConsents > 0 ? (analyticsAccepted / totalConsents) * 100 : 0,
      marketing: marketingAccepted,
      marketingPercentage: totalConsents > 0 ? (marketingAccepted / totalConsents) * 100 : 0,
    },
    termsAcceptance: {
      accepted: termsAccepted,
      acceptedPercentage: totalConsents > 0 ? (termsAccepted / totalConsents) * 100 : 0,
      notAccepted: termsNotAccepted,
    },
    consentsByDate,
    lastUpdated: Timestamp.now(),
  };
}

/**
 * Get behavior statistics (admin only)
 */
export async function getBehaviorStatistics(): Promise<{
  totalEvents: number;
  eventsByType: Record<string, number>;
  topPages: Array<{ path: string; count: number }>;
  topEvents: Array<{ name: string; count: number }>;
}> {
  const allBehaviors = await getUserBehaviors({ limitCount: 10000 }); // Limit for performance
  
  const totalEvents = allBehaviors.length;
  
  // Events by type
  const eventsByType: Record<string, number> = {};
  allBehaviors.forEach(b => {
    eventsByType[b.eventType] = (eventsByType[b.eventType] || 0) + 1;
  });
  
  // Top pages
  const pageViews: Record<string, number> = {};
  allBehaviors
    .filter(b => b.eventType === 'page_view' && b.pagePath)
    .forEach(b => {
      pageViews[b.pagePath!] = (pageViews[b.pagePath!] || 0) + 1;
    });
  
  const topPages = Object.entries(pageViews)
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  
  // Top events
  const eventCounts: Record<string, number> = {};
  allBehaviors.forEach(b => {
    eventCounts[b.eventName] = (eventCounts[b.eventName] || 0) + 1;
  });
  
  const topEvents = Object.entries(eventCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  
  return {
    totalEvents,
    eventsByType,
    topPages,
    topEvents,
  };
}
