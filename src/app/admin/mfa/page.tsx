"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/firebaseClient";
import { multiFactor, TotpMultiFactorGenerator, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithCustomToken, onAuthStateChanged } from "firebase/auth";

export default function EnableMfa() {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [enrollmentSecret, setEnrollmentSecret] = useState<ReturnType<typeof TotpMultiFactorGenerator.generateSecret> extends Promise<infer T> ? T | null : null>(null);
  const [otpCode, setOtpCode] = useState<string>("");
  const [isSignedIn, setIsSignedIn] = useState<boolean>(!!auth.currentUser);
  const [devEmail, setDevEmail] = useState<string>("");
  const [devPassword, setDevPassword] = useState<string>("DevP@ssw0rd!");
  const [devBusy, setDevBusy] = useState(false);
  const isProd = process.env.NODE_ENV === 'production';

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setIsSignedIn(!!u));
    return () => unsub();
  }, []);

  async function handleDevSignIn() {
    if (isProd) return; // safety guard, UI shouldn't show in prod
    if (!devEmail) return alert('Inserisci una email');
    setDevBusy(true);
    try {
      const res = await fetch('/api/dev/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: devEmail, password: devPassword })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Errore API: ${res.status}`);
      }
      const data = await res.json();
      await signInWithCustomToken(auth, data.token);
      alert('✅ Accesso DEV eseguito. Ora puoi abilitare la MFA.');
    } catch (e: any) {
      alert(e?.message || String(e));
    } finally {
      setDevBusy(false);
    }
  }

  async function handleEnable() {
    setIsLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        alert("Devi aver effettuato l'accesso per abilitare la MFA");
        return;
      }

      // Re-auth richiesta da Firebase per operazioni sensibili
      const password = prompt("Inserisci di nuovo la tua password per continuare:");
      if (!password || !user.email) {
        setIsLoading(false);
        return;
      }
      const cred = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, cred);

      const session = await multiFactor(user).getSession();
      const secret = await TotpMultiFactorGenerator.generateSecret(session);
      setEnrollmentSecret(secret as any);

      const url = secret.generateQrCodeUrl(user.email, "TaglioCorto");
      const qr = await QRCode.toDataURL(url);

      setQrUrl(qr);
      setSecretKey(secret.secretKey);
      // Ora l'utente vede il QR e inserirà il codice nell'input sottostante.
    } catch (e: any) {
      alert(e?.message || String(e));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleConfirmCode() {
    try {
      const user = auth.currentUser;
      if (!user) return alert('Sessione non valida, riesegui il login');
      if (!enrollmentSecret) return alert('Segreto non disponibile, riprova l\'abilitazione');
      if (!otpCode || otpCode.trim().length < 6) return alert('Inserisci il codice a 6 cifre');

      const assertion = TotpMultiFactorGenerator.assertionForEnrollment(enrollmentSecret as any, otpCode.trim());
      await multiFactor(user).enroll(assertion, "Authenticator personale");
      alert('✅ 2FA attivata con successo');
      setOtpCode('');
    } catch (e: any) {
      alert(e?.message || String(e));
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-4 py-6">
      <h1 className="text-2xl font-semibold">Abilita MFA (TOTP)</h1>
      <p className="text-sm text-muted-foreground">
        Proteggi il tuo account abilitando l'autenticazione a due fattori con un'app Authenticator.
      </p>
      {!isSignedIn && !isProd && (
        <div className="rounded border p-4 space-y-3">
          <p className="text-sm font-medium">Accesso DEV (solo sviluppo)</p>
          <div className="space-y-2">
            <label className="text-xs">Email</label>
            <Input value={devEmail} onChange={(e) => setDevEmail(e.target.value)} placeholder="tuo@email.com" />
          </div>
          <div className="space-y-2">
            <label className="text-xs">Password (solo per creazione utente se non esiste)</label>
            <Input type="password" value={devPassword} onChange={(e) => setDevPassword(e.target.value)} />
          </div>
          <Button onClick={handleDevSignIn} disabled={devBusy}>
            {devBusy ? 'Attendere...' : 'Accedi in DEV'}
          </Button>
          <p className="text-xs text-muted-foreground">Questa sezione è attiva solo in sviluppo e usa un custom token.</p>
        </div>
      )}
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
      {qrUrl && (
        <div className="space-y-2">
          <label className="text-sm">Codice a 6 cifre</label>
          <Input
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0,6))}
            placeholder="000000"
          />
          <Button onClick={handleConfirmCode} disabled={!otpCode || otpCode.length < 6}>Conferma codice</Button>
        </div>
      )}
    </div>
  );
}
