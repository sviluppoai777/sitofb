
"use client";

import { lazy, Suspense, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAdminAuth } from '@/hooks/use-admin-auth';

const UserManagementTable = lazy(() => import('@/components/admin/user-management-table'));

function UsersPageContent() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAdminAuth();

  const userTableLoadingFallback = (
     <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4">Caricamento utenti...</p>
      </div>
  );

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
        <p className="ml-4 text-muted-foreground">Verifica autenticazione...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-start">
          <Button variant="outline" asChild>
          <Link href="/admin">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Torna alla Dashboard
          </Link>
          </Button>
      </div>
      <Suspense fallback={userTableLoadingFallback}>
          <UserManagementTable />
      </Suspense>
    </div>
  );
}

export default function UsersPage() {
  const [queryClient] = useState(() => new QueryClient());
  
  return (
    <QueryClientProvider client={queryClient}>
      <UsersPageContent />
    </QueryClientProvider>
  );
}
