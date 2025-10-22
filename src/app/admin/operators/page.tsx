
"use client";

import { lazy, Suspense, useState } from 'react';
import type { Barber, UnavailabilityPeriod, Booking } from '@/types';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient, QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { getBarbers, updateBarberUnavailability, getConflictingBookingsForUnavailability, deleteAppointment } from '@/lib/firebaseService';
import { UnavailabilityConflictsDialog } from '@/components/admin/unavailability-conflicts-dialog';
import { useAdminAuth } from '@/hooks/use-admin-auth';

// Lazy load the dashboard
const OperatorManagementDashboard = lazy(() => import('@/components/admin/operator-management-dashboard'));

function AdminOperatorsContent() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAdminAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Stati per dialog conflitti
  const [isConflictsDialogOpen, setConflictsDialogOpen] = useState(false);
  const [unavailabilityConflicts, setUnavailabilityConflicts] = useState<Booking[]>([]);
  const [pendingUnavailability, setPendingUnavailability] = useState<{
    operatorId: string;
    period: UnavailabilityPeriod;
    action: 'add' | 'remove' | 'edit';
    barberName: string;
  } | null>(null);

  const { data: operators = [], isLoading } = useQuery<Barber[]>({
    queryKey: ['barbers'],
    queryFn: getBarbers,
  });

  const updateUnavailabilityMutation = useMutation({
    mutationFn: ({ operatorId, period, action }: { operatorId: string; period: UnavailabilityPeriod; action: 'add' | 'remove' | 'edit' }) =>
      updateBarberUnavailability(operatorId, period, action),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['barbers'] });
      let toastTitle = "";
      if (variables.action === 'add') toastTitle = "Indisponibilità Aggiunta";
      else if (variables.action === 'remove') toastTitle = "Indisponibilità Rimossa";
      else if (variables.action === 'edit') toastTitle = "Indisponibilità Aggiornata";
      
      toast({
        title: toastTitle,
        description: `Il periodo di indisponibilità è stato aggiornato con successo.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Errore durante l'aggiornamento",
        description: error.message, // Display the specific error message from the backend
        variant: "destructive",
      });
    },
  });

  const handleUpdateOperatorUnavailability = async (
    operatorId: string,
    unavailabilityPeriod: UnavailabilityPeriod,
    action: 'add' | 'remove' | 'edit'
  ) => {
    // Se è una rimozione, procedi direttamente
    if (action === 'remove') {
      updateUnavailabilityMutation.mutate({ operatorId, period: unavailabilityPeriod, action });
      return;
    }
    
    // Per add/edit, verifica conflitti prima
    try {
      const conflicts = await getConflictingBookingsForUnavailability(operatorId, unavailabilityPeriod);
      
      if (conflicts.length > 0) {
        // Mostra dialog conflitti
        const barber = operators.find(b => b.id === operatorId);
        setUnavailabilityConflicts(conflicts);
        setPendingUnavailability({
          operatorId,
          period: unavailabilityPeriod,
          action,
          barberName: barber?.name || 'Operatore',
        });
        setConflictsDialogOpen(true);
      } else {
        // Nessun conflitto, procedi
        updateUnavailabilityMutation.mutate({ operatorId, period: unavailabilityPeriod, action });
      }
    } catch (error) {
      toast({
        title: 'Errore',
        description: 'Impossibile verificare i conflitti',
        variant: 'destructive',
      });
    }
  };
  
  // Handler per dialog conflitti
  const handleDeleteConflict = async (id: string) => {
    await deleteAppointment(id);
    setUnavailabilityConflicts(prev => prev.filter(c => c.id !== id));
    queryClient.invalidateQueries({ queryKey: ['appointments'] });
  };
  
  const handleEditConflict = (booking: Booking) => {
    // Chiudi dialog e naviga alla dashboard principale per modificare
    setConflictsDialogOpen(false);
    toast({
      title: 'Modifica Prenotazione',
      description: 'Vai alla dashboard principale per modificare questa prenotazione',
    });
  };
  
  const handleProceedWithUnavailability = () => {
    if (!pendingUnavailability) return;
    
    // Procedi solo se non ci sono più conflitti
    if (unavailabilityConflicts.length === 0) {
      updateUnavailabilityMutation.mutate({
        operatorId: pendingUnavailability.operatorId,
        period: pendingUnavailability.period,
        action: pendingUnavailability.action,
      });
      
      setPendingUnavailability(null);
      setUnavailabilityConflicts([]);
      setConflictsDialogOpen(false);
    }
  };
  
  const handleCancelUnavailability = () => {
    setPendingUnavailability(null);
    setUnavailabilityConflicts([]);
    setConflictsDialogOpen(false);
  };


  const operatorDashboardLoadingFallback = (
     <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4">Caricamento gestione operatori...</p>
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

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
        <p className="ml-4 text-muted-foreground">Caricamento operatori...</p>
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
      <Suspense fallback={operatorDashboardLoadingFallback}>
        <OperatorManagementDashboard
          operators={operators}
          onUpdateOperatorUnavailability={handleUpdateOperatorUnavailability}
        />
      </Suspense>
      
      {/* Dialog conflitti indisponibilità */}
      <UnavailabilityConflictsDialog
        isOpen={isConflictsDialogOpen}
        onOpenChange={setConflictsDialogOpen}
        conflicts={unavailabilityConflicts}
        unavailabilityPeriod={pendingUnavailability?.period || null}
        barberName={pendingUnavailability?.barberName || ''}
        onDeleteConflict={handleDeleteConflict}
        onEditConflict={handleEditConflict}
        onProceedAnyway={handleProceedWithUnavailability}
        onCancel={handleCancelUnavailability}
      />
    </div>
  );
}


export default function AdminOperatorsPage() {
    const [queryClient] = useState(() => new QueryClient());
    
    return (
        <QueryClientProvider client={queryClient}>
            <AdminOperatorsContent />
        </QueryClientProvider>
    )
}
