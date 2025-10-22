"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

const ADMIN_UIDS = ['f4ByoeZCpkTueZisaqFMrcqgjXB3', 'o2sbbMPm43UBbtSxamGob4qohDx1'];

export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Verifica che l'utente sia effettivamente un admin
        if (ADMIN_UIDS.includes(user.uid)) {
          setIsAuthenticated(true);
          setCurrentUser(user);
        } else {
          // Utente autenticato ma non admin
          toast({
            title: "Accesso Negato",
            description: "Non hai i permessi per accedere al pannello admin.",
            variant: "destructive"
          });
          signOut(auth);
          router.replace('/admin/login');
        }
      } else {
        setCurrentUser(null);
        // If no user, redirect to the admin login page
        router.replace('/admin/login');
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router, toast]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAuthenticated(false);
      toast({ title: "Logout effettuato." });
      router.push('/admin/login');
    } catch (error) {
      console.error("Error signing out admin:", error);
      toast({
        title: "Errore Logout",
        description: "Impossibile effettuare il logout.",
        variant: "destructive"
      });
    }
  };

  return {
    isAuthenticated,
    isLoading,
    currentUser,
    handleLogout,
    isAdmin: isAuthenticated && currentUser ? ADMIN_UIDS.includes(currentUser.uid) : false
  };
}
