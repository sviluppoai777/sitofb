"use client";

import { useState } from "react";
import { auth } from "@/lib/firebaseClient";
import { multiFactor, TotpMultiFactorGenerator, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";

export default function SecuritySettingsPage() {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleEnable() {
    setIsLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        alert("Devi aver effettuato l'accesso per abilitare la MFA");
        return;
      }

      const password = prompt("Inserisci di nuovo la tua password per continuare:");
      if (!password || !user.email) {
        setIsLoading(false);
        return;
      }
      const cred = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, cred);

      const session = await multiFactor(user).getSession();
      const secret = await TotpMultiFactorGenerator.generateSecret(session);

      const url = secret.generateQrCodeUrl(user.email, "TaglioCorto");
      const qr = await QRCode.toDataURL(url);

      setQrUrl(qr);
      setSecretKey(secret.secretKey);

      const code = prompt("Scansiona il QR con l'Authenticator e inserisci il codice a 6 cifre:");
      if (!code) {
        setIsLoading(false);
        return;
      }
      const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, code);
      await multiFactor(user).enroll(assertion, "Authenticator personale");
      alert("✅ 2FA attivata con successo");
    } catch (err: any) {
      console.error("Errore abilitazione MFA:", err);
      alert(`Errore: ${err?.message || "imprevisto"}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-4 py-6">
      <h1 className="text-2xl font-semibold">Sicurezza Account</h1>
      <p className="text-sm text-muted-foreground">
        Abilita l'autenticazione a due fattori (TOTP) per proteggere il tuo account.
      </p>
      <Button onClick={handleEnable} disabled={isLoading}>
        {isLoading ? "Attendere..." : "Abilita MFA TOTP"}
      </Button>
      {qrUrl && (
        <div className="space-y-2">
          <img src={qrUrl} alt="QR code" className="w-56 h-56" />
          <p className="text-sm">Inquadra questo QR con Google Authenticator o app compatibile.</p>
        </div>
      )}
      {secretKey && (
        <p className="text-sm">
          Secret key (backup): <span className="font-mono break-all">{secretKey}</span>
        </p>
      )}
    </div>
  );
}
