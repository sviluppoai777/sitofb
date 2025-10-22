"use client";
import React from "react";
import { useCookieConsent } from "./cookie-consent-context";

export default function ManageCookieLink({ className = "hover:text-primary hover:underline" }: { className?: string }) {
  const { openSettings } = useCookieConsent();
  return (
    <button type="button" onClick={openSettings} className={className} aria-label="Gestisci preferenze cookie">
      Gestisci cookie
    </button>
  );
}
