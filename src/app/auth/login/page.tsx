
"use client";

import AuthForm from '@/components/auth/auth-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Regular user is logged in, send to home page
        router.replace('/');
      } else {
        // User is not logged in, allow them to see the login/register form
        setCheckingAuth(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Verifica stato autenticazione...</p>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader className="text-center">
        <Link href="/" className="inline-block mb-4">
          <div className="flex flex-col items-center group">
            <span className="text-3xl font-bold font-title text-[hsl(var(--brand-red))]">Taglio Corto</span>
          </div>
        </Link>
        <CardTitle className="text-2xl font-title">Accedi o Registrati</CardTitle>
        <CardDescription>Inserisci le tue credenziali per accedere ai nostri servizi o crea un nuovo account.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm mode="login" />
      </CardContent>
    </Card>
  );
}
