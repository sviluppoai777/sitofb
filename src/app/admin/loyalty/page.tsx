
"use client";

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import LoyaltyManager from '@/components/admin/loyalty-manager';
import { useAdminAuth } from '@/hooks/use-admin-auth';

export default function LoyaltyPage() {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [queryClient] = useState(() => new QueryClient());

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
        <p className="ml-4 text-muted-foreground">Verifica autenticazione...</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div className="container mx-auto px-4 py-8">
        <LoyaltyManager />
      </div>
    </QueryClientProvider>
  );
}
