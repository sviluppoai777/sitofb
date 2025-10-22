"use client";
import React, { useState, useEffect } from "react";
import { useCookieConsent } from "./cookie-consent-context";

export default function CookieSettingsModal() {
  const { isSettingsOpen, closeSettings, savePreferences, acceptAll, rejectAll, state } = useCookieConsent();
  const [analytics, setAnalytics] = useState(state.prefs.analytics);
  const [marketing, setMarketing] = useState(state.prefs.marketing);

  useEffect(() => {
    if (isSettingsOpen) {
      setAnalytics(state.prefs.analytics);
      setMarketing(state.prefs.marketing);
    }
  }, [isSettingsOpen, state.prefs.analytics, state.prefs.marketing]);

  if (!isSettingsOpen) return null;

  return (
    <div className="fixed inset-0 z-[1100]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeSettings} />

      {/* Modal */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-xl rounded-2xl border border-border bg-background shadow-2xl">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Impostazioni Cookie</h2>
            <p className="text-sm text-foreground/70 mt-1">
              Gestisci le preferenze per le diverse categorie di cookie. I cookie tecnici sono sempre attivi.
            </p>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <input type="checkbox" checked readOnly className="mt-1" aria-label="Cookie tecnici necessari" />
              <div>
                <p className="font-medium">Tecnici (necessari)</p>
                <p className="text-sm text-foreground/70">Necessari al funzionamento del sito. Sempre attivi.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <input id="analytics" type="checkbox" className="mt-1" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
              <div>
                <label htmlFor="analytics" className="font-medium">Analitici</label>
                <p className="text-sm text-foreground/70">Statistica aggregata (es. Google Analytics).</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <input id="marketing" type="checkbox" className="mt-1" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
              <div>
                <label htmlFor="marketing" className="font-medium">Profilazione/Marketing</label>
                <p className="text-sm text-foreground/70">Pubblicità personalizzata e remarketing.</p>
              </div>
            </div>
          </div>
          <div className="p-6 border-t flex flex-col sm:flex-row gap-2 sm:justify-end">
            <button
              onClick={() => savePreferences({ analytics, marketing })}
              className="px-4 py-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition"
            >
              Salva preferenze
            </button>
            <button
              onClick={acceptAll}
              className="px-4 py-2 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition"
            >
              Accetta tutti
            </button>
            <button
              onClick={rejectAll}
              className="px-4 py-2 rounded-full bg-muted hover:bg-muted/70 text-foreground/90 transition"
            >
              Rifiuta non necessari
            </button>
            <button
              onClick={closeSettings}
              className="px-4 py-2 rounded-full text-foreground/70 hover:text-foreground/90"
            >
              Chiudi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
