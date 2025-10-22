"use client";
import React from "react";
import Link from "next/link";
import { useCookieConsent } from "./cookie-consent-context";

export default function CookieBanner() {
  const { isBannerVisible, acceptAll, rejectAll, openSettings } = useCookieConsent();
  if (!isBannerVisible) return null;

  return (
    <div className="fixed inset-0 z-[1000] pointer-events-none">
      {/* Backdrop to block interactions */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto"></div>

      {/* Banner */}
      <div className="absolute left-0 right-0 bottom-4 md:bottom-6 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-border bg-background text-foreground shadow-2xl">
          <div className="p-4 md:p-6 flex gap-4 items-start">
            <div className="select-none text-2xl md:text-3xl animate-[wiggle_10s_infinite]" aria-hidden>🍪</div>
            <div className="flex-1 text-sm md:text-base">
              <p className="text-foreground">
                Questo sito utilizza cookie per offrirti la migliore esperienza. Puoi accettare tutto, gestire preferenze o rifiutare. <Link href="/cookie" className="underline text-primary hover:text-primary/80">Leggi la Cookie Policy</Link>.
              </p>
            </div>
            <div className="flex flex-col md:flex-row gap-2 md:items-center">
              <button
                onClick={rejectAll}
                className="px-4 py-2 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition"
              >
                Rifiuta
              </button>
              <button
                onClick={openSettings}
                className="px-4 py-2 rounded-full bg-muted text-foreground/90 hover:bg-muted/70 transition"
              >
                Impostazioni
              </button>
              <button
                onClick={acceptAll}
                className="px-5 py-2 rounded-full bg-primary text-primary-foreground shadow-md hover:shadow-primary/40 hover:bg-primary/90 transition animate-[pulse_2s_ease-in-out_infinite]"
              >
                Accetta tutti
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes wiggle { 0%, 97%, 100% { transform: rotate(0deg);} 98% { transform: rotate(6deg);} 99% { transform: rotate(-6deg);} }
        @keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.35);} 50% { box-shadow: 0 0 0 12px rgba(59,130,246,0);} }
      `}</style>
    </div>
  );
}
