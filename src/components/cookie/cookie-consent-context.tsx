"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { savePrivacyConsent, trackCookieChange } from "@/lib/privacyTracking";
import { auth } from "@/lib/firebase";

export type CookiePreferences = {
  necessary: true; // always true
  analytics: boolean;
  marketing: boolean;
};

export type CookieConsentState = {
  hasMadeChoice: boolean; // user interacted at least once
  prefs: CookiePreferences;
};

const STORAGE_KEY = "tc_cookie_consent_v1";

function loadFromStorage(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed &&
      typeof parsed.hasMadeChoice === "boolean" &&
      parsed.prefs && typeof parsed.prefs.analytics === "boolean" && typeof parsed.prefs.marketing === "boolean"
    ) {
      return {
        hasMadeChoice: parsed.hasMadeChoice,
        prefs: {
          necessary: true,
          analytics: !!parsed.prefs.analytics,
          marketing: !!parsed.prefs.marketing,
        },
      };
    }
  } catch {}
  return null;
}

function saveToStorage(state: CookieConsentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/**
 * Save cookie preferences to Firestore database
 * This enables admin to see all user privacy choices
 * 
 * NOTA: Disabilitato - salviamo i consensi solo durante la prenotazione
 * quando abbiamo i dati completi dell'utente (nome, email, telefono)
 */
async function saveToDatabase(prefs: CookiePreferences, userId?: string) {
  try {
    // DISABILITATO: Non salvare consensi dal banner cookie
    // I consensi verranno salvati in booking_consents durante la prenotazione
    
    // await savePrivacyConsent({
    //   cookiePreferences: {
    //     necessary: prefs.necessary,
    //     analytics: prefs.analytics,
    //     marketing: prefs.marketing,
    //   },
    //   userId,
    // });
    
    // // Track the cookie change event
    // await trackCookieChange(prefs, userId);
    
    console.log('Cookie preferences saved to localStorage only (database save disabled)');
  } catch (error) {
    console.error('Failed to save cookie preferences to database:', error);
    // Don't throw - localStorage is primary, database is for analytics
  }
}

// Context
export type CookieConsentContextType = {
  state: CookieConsentState;
  isBannerVisible: boolean;
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  acceptAll: () => void;
  rejectAll: () => void;
  savePreferences: (prefs: Omit<CookiePreferences, "necessary">) => void;
};

const CookieConsentContext = createContext<CookieConsentContextType | undefined>(undefined);

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) throw new Error("useCookieConsent must be used within CookieConsentProvider");
  return ctx;
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  // Track current user ID from Firebase Auth
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);
  
  // Avoid SSR flash by deferring storage access to client and gating visibility until hydration
  const [state, setState] = useState<CookieConsentState>({
    hasMadeChoice: false,
    prefs: { necessary: true, analytics: false, marketing: false },
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Banner visible if no choice yet
  const isBannerVisible = isHydrated && !state.hasMadeChoice && !settingsOpen;

  useEffect(() => {
    // Hydrate on client and load stored preferences
    setIsHydrated(true);
    const stored = loadFromStorage();
    if (stored) {
      setState(stored);
    }
    
    // Listen to auth state changes to get user ID
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUserId(user?.uid);
    });
    
    return () => unsubscribe();
    // No deps: run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isHydrated && state.hasMadeChoice) {
      // Save to localStorage
      saveToStorage(state);
      
      // Save to database for admin analytics
      saveToDatabase(state.prefs, currentUserId);
    }
  }, [state, isHydrated, currentUserId]);

  // Block scroll and interactions while banner visible or settings open
  useEffect(() => {
    const shouldBlock = isBannerVisible || settingsOpen;
    if (shouldBlock) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isBannerVisible, settingsOpen]);

  const acceptAll = useCallback(() => {
    const newPrefs = { necessary: true as const, analytics: true, marketing: true };
    setState({ hasMadeChoice: true, prefs: newPrefs });
  }, []);

  const rejectAll = useCallback(() => {
    const newPrefs = { necessary: true as const, analytics: false, marketing: false };
    setState({ hasMadeChoice: true, prefs: newPrefs });
  }, []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const savePreferences = useCallback((prefs: Omit<CookiePreferences, "necessary">) => {
    const newPrefs = { necessary: true as const, analytics: !!prefs.analytics, marketing: !!prefs.marketing };
    setState({ hasMadeChoice: true, prefs: newPrefs });
    setSettingsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ state, isBannerVisible, isSettingsOpen: settingsOpen, openSettings, closeSettings, acceptAll, rejectAll, savePreferences }),
    [state, isBannerVisible, settingsOpen, openSettings, closeSettings, acceptAll, rejectAll, savePreferences]
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

