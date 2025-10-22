"use client";
import React from "react";
import { CookieConsentProvider } from "./cookie-consent-context";
import CookieSettingsModal from "./cookie-settings-modal";
import CookieBanner from "./cookie-banner";

export default function CookieProviderApp({ children }: { children: React.ReactNode }) {
  return (
    <CookieConsentProvider>
      {children}
      <CookieBanner />
      <CookieSettingsModal />
    </CookieConsentProvider>
  );
}
