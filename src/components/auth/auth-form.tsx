
"use client";

import { useState, useEffect } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, LogIn, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';

import { auth } from '@/lib/firebaseClient';
import { createUserWithEmailAndPassword, AuthError, updateProfile } from 'firebase/auth';
import { loginWithMfa } from '@/lib/auth/login';
import { checkPhoneAvailability, normalizePhoneNumber } from '@/lib/cloudFunctions';

const loginSchema = z.object({
  email: z.string().email("L'email non è valida."),
  password: z.string().min(1, "La password è richiesta"),
});

const registrationSchema = z.object({
  name: z.string()
    .min(2, "Il nome e cognome devono contenere almeno 2 caratteri.")
    .max(70, "Nome e cognome troppo lunghi.")
    .regex(/^[a-zA-ZàáâäãåąčćęèéêëėįìíîïłńòóôöõøùúûüųūÿýżźñçčšžÀÁÂÄÃÅĄĆČĖĘÈÉÊËĖĮÌÍÎÏŁŃÒÓÔÖÕØÙÚÛÜŲŪŸÝŻŹÑßÇŒÆČŠŽ∂ð ,.'-]+$/u,
           "Nome e cognome non validi. Usa solo lettere, spazi e ', . -"),
  phone: z.string()
    .regex(/^(?:\+39\s?)?(?:(?:3[0-9]{2})|(?:0\d{1,4}))\s?\d{6,8}$/,
           "Numero di telefono non valido. Esempio: +39 3331234567 oppure 061234567."),
  email: z.string().email("Indirizzo email non valido"),
  password: z.string()
    .min(8, "La password deve contenere almeno 8 caratteri")
    .regex(/[A-Z]/, "Deve contenere almeno una lettera maiuscola")
    .regex(/[a-z]/, "Deve contenere almeno una lettera minuscola")
    .regex(/[0-9]/, "Deve contenere almeno un numero")
    .regex(/[^A-Za-z0-9]/, "Deve contenere almeno un simbolo"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Le password non coincidono",
  path: ["confirmPassword"],
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegistrationFormValues = z.infer<typeof registrationSchema>;

interface AuthFormProps {
  mode: 'login' | 'register';
  isAdminLogin?: boolean;
}

export default function AuthForm({ mode, isAdminLogin = false }: AuthFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [authMode, setAuthMode] = useState(mode);
  const [isLoading, setIsLoading] = useState(false);
  // Admin lockout state (client-side)
  const MAX_FAILS = 5;
  const LOCK_MINUTES = 15; // lock duration
  const LS_FAILS_KEY = 'admin_login_fail_count';
  const LS_LOCK_UNTIL_KEY = 'admin_login_lock_until';
  const [adminFailCount, setAdminFailCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return parseInt(localStorage.getItem(LS_FAILS_KEY) || '0', 10) || 0;
    } catch { return 0; }
  });
  const [adminLockUntil, setAdminLockUntil] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const v = localStorage.getItem(LS_LOCK_UNTIL_KEY);
      return v ? parseInt(v, 10) : null;
    } catch { return null; }
  });

  const currentSchema = authMode === 'login' ? loginSchema : registrationSchema;

  const form = useForm<LoginFormValues | RegistrationFormValues>({
    resolver: zodResolver(currentSchema),
    defaultValues: authMode === 'login'
      ? { email: "", password: "" }
      : { name: "", phone: "", email: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    setAuthMode(mode);
    form.reset(mode === 'login'
      ? { email: "", password: "" }
      : { name: "", phone: "", email: "", password: "", confirmPassword: "" }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, form.reset]);

  const getLockFromStorage = () => {
    try {
      const fails = parseInt(localStorage.getItem(LS_FAILS_KEY) || '0', 10) || 0;
      const lockStr = localStorage.getItem(LS_LOCK_UNTIL_KEY);
      const until = lockStr ? parseInt(lockStr, 10) : null;
      return { fails, until };
    } catch { return { fails: 0, until: null as number | null }; }
  };

  const isLockedNow = () => {
    if (!isAdminLogin) return { locked: false, remaining: 0 };
    const { until } = getLockFromStorage();
    const locked = !!until && Date.now() < until;
    const remaining = locked ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0;
    return { locked, remaining };
  };

  const { locked: isAdminLocked, remaining: lockRemainingSeconds } = isLockedNow();

  const setLockout = (fails: number, lockUntil: number | null) => {
    try {
      localStorage.setItem(LS_FAILS_KEY, String(fails));
      if (lockUntil) localStorage.setItem(LS_LOCK_UNTIL_KEY, String(lockUntil));
      else localStorage.removeItem(LS_LOCK_UNTIL_KEY);
    } catch {}
    setAdminFailCount(fails);
    setAdminLockUntil(lockUntil);
  };

  const onSubmit = async (data: LoginFormValues | RegistrationFormValues) => {
    setIsLoading(true);

    if (authMode === 'login') {
      const loginData = data as LoginFormValues;
      // If admin login is locked, block immediately
      if (isAdminLocked) {
        setIsLoading(false);
        const mins = Math.floor(lockRemainingSeconds / 60);
        const secs = lockRemainingSeconds % 60;
        toast({
          title: 'Accesso bloccato',
          description: `Troppi tentativi falliti. Riprova tra ${mins}m ${secs}s.`,
          variant: 'destructive'
        });
        return;
      }
      try {
        await loginWithMfa(loginData.email, loginData.password);
        toast({
            title: "Accesso Riuscito",
            description: isAdminLogin ? "Reindirizzamento al pannello di amministrazione..." : "Reindirizzamento alla tua dashboard...",
        });
        // Reset lockout on success (only for admin)
        if (isAdminLogin) {
          setLockout(0, null);
        }
        // Redirect based on whether it's an admin or user login
        router.push(isAdminLogin ? '/admin' : '/dashboard');
      } catch (error) {
        const authError = error as AuthError;
        let errorMessage = "Credenziali non valide o utente non trovato.";
        // Handle Firebase auth errors
        switch (authError.code) {
          case 'auth/user-not-found':
          case 'auth/wrong-password':
          case 'auth/invalid-credential':
            errorMessage = "Email o password errati. Riprova.";
            break;
          case 'auth/invalid-email':
            errorMessage = "L'indirizzo email non è valido.";
            break;
          default:
            errorMessage = `Errore di login: ${authError.message}`;
        }
        toast({
          title: "Errore Login",
          description: errorMessage,
          variant: "destructive",
        });
        form.setValue("password", "");
        // Increment lockout counters for admin wrong password/user-not-found
        if (isAdminLogin && ['auth/user-not-found','auth/wrong-password','auth/invalid-credential'].includes(authError.code)) {
          const { fails } = getLockFromStorage();
          const nextFails = (Number.isFinite(fails) ? fails : adminFailCount) + 1;
          if (nextFails >= MAX_FAILS) {
            const until = Date.now() + LOCK_MINUTES * 60 * 1000;
            setLockout(nextFails, until);
            const mins = LOCK_MINUTES;
            toast({
              title: 'Account admin temporaneamente bloccato',
              description: `Troppi tentativi falliti. Riprova tra ${mins} minuti.`,
              variant: 'destructive',
            });
          } else {
            setLockout(nextFails, null);
            toast({
              title: `Tentativo fallito (${nextFails}/${MAX_FAILS})`,
              description: nextFails === MAX_FAILS - 1 ? 'Attenzione: al prossimo errore il login verrà bloccato per 15 minuti.' : undefined,
            });
          }
        }
      }
    } else { // authMode === 'register'
      const registerData = data as RegistrationFormValues;
      try {
        // Check phone number availability using Cloud Function
        const normalizedPhone = normalizePhoneNumber(registerData.phone);
        const phoneCheck = await checkPhoneAvailability({ phoneNumber: normalizedPhone });
        
        if (!phoneCheck.available) {
          toast({
            title: "Numero di telefono già in uso",
            description: "Questo numero di telefono è già registrato. Usa un altro numero o effettua il login.",
            variant: "destructive",
          });
          setIsLoading(false);
          return;
        }
        
        const userCredential = await createUserWithEmailAndPassword(auth, registerData.email, registerData.password);
        
        await updateProfile(userCredential.user, { displayName: registerData.name });

        toast({
          title: "Registrazione Riuscita!",
          description: `Benvenuto/a, ${registerData.name}! Ora puoi effettuare il login.`,
        });
        
        setAuthMode('login');
        form.reset({ email: registerData.email, password: "" });
      } catch (error) {
        const authError = error as AuthError;
        let errorMessage = "Errore durante la registrazione. Riprova.";
        // Handle Firebase registration errors
        switch (authError.code) {
          case 'auth/email-already-in-use':
            errorMessage = "Questo indirizzo email è già in uso.";
            break;
          case 'auth/weak-password':
            errorMessage = "La password fornita è troppo debole. Assicurati che rispetti i criteri di complessità.";
            break;
          case 'auth/invalid-email':
            errorMessage = "L'indirizzo email non è valido.";
            break;
          default:
            errorMessage = `Errore Firebase: ${authError.message}`;
        }
        toast({
          title: "Errore Registrazione",
          description: errorMessage,
          variant: "destructive",
        });
      }
    }
    setIsLoading(false);
  };

  if (isAdminLogin) {
     return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="email-admin">Email</Label>
              <Input
                id="email-admin"
                type="email"
                placeholder="admin@esempio.com"
                {...(form.register as any)("email")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.email as any)?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="password-admin">Password</Label>
              <Input
                id="password-admin"
                type="password"
                placeholder="••••••••"
                 {...(form.register as any)("password")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.password as any)?.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              Accedi
            </Button>
        </form>
     )
  }

  return (
    <div className="space-y-6">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {authMode === 'login' ? (
          <>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="mario.rossi@email.com"
                {...(form.register as any)("email")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.email as any)?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="password-login">Password</Label>
              <Input
                id="password-login"
                type="password"
                placeholder="••••••••"
                {...(form.register as any)("password")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.password as any)?.message}</p>
              )}
            </div>
          </>
        ) : (
          <>
            <div>
              <Label htmlFor="name">Nome e Cognome</Label>
              <Input
                id="name"
                placeholder="Mario Rossi"
                {...(form.register as any)("name")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.getFieldState('name').error && (
                <p className="text-sm text-destructive mt-1">{form.getFieldState('name').error?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="phone">Numero di Telefono</Label>
              <Input
                id="phone"
                placeholder="+39 333 1234567"
                {...(form.register as any)("phone")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.getFieldState('phone').error && (
                <p className="text-sm text-destructive mt-1">{form.getFieldState('phone').error?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="email-register">Email</Label>
              <Input
                id="email-register"
                type="email"
                placeholder="latuaemail@esempio.com"
                {...(form.register as any)("email")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.email as any)?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="password-register">Password</Label>
              <Input
                id="password-register"
                type="password"
                placeholder="••••••••"
                {...(form.register as any)("password")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive mt-1">{(form.formState.errors.password as any)?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="confirmPassword">Conferma Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                {...(form.register as any)("confirmPassword")}
                disabled={isLoading}
                className="mt-1"
              />
              {form.getFieldState('confirmPassword').error && (
                <p className="text-sm text-destructive mt-1">{form.getFieldState('confirmPassword').error?.message}</p>
              )}
            </div>
          </>
        )}

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            authMode === 'login' ? <LogIn className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />
          )}
          {authMode === 'login' ? 'Accedi' : 'Registrati'}
        </Button>
      </form>

      <Separator />

      <div className="text-center text-sm">
        {authMode === 'login' ? (
          <>
            Non hai un account?{' '}
            <Button variant="link" className="p-0 h-auto" onClick={() => { setAuthMode('register'); form.clearErrors(); }}>
              Registrati
            </Button>
          </>
        ) : (
          <>
            Hai già un account?{' '}
            <Button variant="link" className="p-0 h-auto" onClick={() => { setAuthMode('login'); form.clearErrors(); }}>
              Accedi
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
