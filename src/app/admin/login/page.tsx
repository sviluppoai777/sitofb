
"use client";

import AuthForm from '@/components/auth/auth-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is logged in, redirect to the main admin dashboard
        router.replace('/admin');
      } else {
        // User is not logged in, show the login form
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
    <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-title">Accesso Area Amministrativa</CardTitle>
            <CardDescription>Inserisci le tue credenziali da amministratore per continuare.</CardDescription>
          </CardHeader>
          <CardContent>
            <AuthForm mode="login" isAdminLogin={true} />
          </CardContent>
        </Card>
    </div>
  );
}
