
"use client";

import { lazy, Suspense, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/hooks/use-admin-auth';

const AdminDashboard = lazy(() => import('@/components/admin/admin-dashboard'));

export default function AdminPage() {
  const { isAuthenticated, isLoading, handleLogout } = useAdminAuth();
  
  // Crea il queryClient una sola volta
  const [queryClient] = useState(() => new QueryClient());

  // Non renderizzare nulla finché l'autenticazione non è verificata
  if (isLoading) { 
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
        <p className="ml-4 text-muted-foreground">Verifica autenticazione...</p>
      </div>
    );
  }

  // Se non autenticato, non renderizzare nulla (il redirect avviene nell'hook)
  if (!isAuthenticated) {
    return null;
  }

  const dashboardLoadingFallback = (
    <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
      <Loader2 className="h-8 w-8 animate-spin" />
      <p className="ml-4">Caricamento dashboard amministratore...</p>
    </div>
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={dashboardLoadingFallback}>
        <AdminDashboard onLogout={handleLogout} />
      </Suspense>
    </QueryClientProvider>
  );
}
