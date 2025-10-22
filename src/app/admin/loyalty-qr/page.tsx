"use client";

import { Loader2 } from 'lucide-react';
import LoyaltyQRScreen from '@/components/admin/loyalty-qr-screen';
import { useAdminAuth } from '@/hooks/use-admin-auth';

export default function LoyaltyQRPage() {
  const { isAuthenticated, isLoading } = useAdminAuth();

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
        <p className="ml-4 text-muted-foreground">Verifica autenticazione...</p>
      </div>
    );
  }

  return <LoyaltyQRScreen />;
}
