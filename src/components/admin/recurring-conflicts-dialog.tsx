"use client";

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Trash2, Edit, X } from 'lucide-react';
import type { Appointment } from '@/types';

export interface ConflictingBooking {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string; // Alias per appointmentDate (compatibilità Appointment)
  time: string; // Alias per appointmentTime (compatibilità Appointment)
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:MM
  operatorId: string;
  serviceId: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  conflictDate: Date;
}

interface RecurringConflictsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  conflicts: ConflictingBooking[];
  onDeleteConflict: (id: string) => Promise<void>;
  onEditConflict: (appointment: Appointment) => void;
  onProceedAnyway: () => void;
  onCancel: () => void;
}

export function RecurringConflictsDialog({
  isOpen,
  onOpenChange,
  conflicts,
  onDeleteConflict,
  onEditConflict,
  onProceedAnyway,
  onCancel,
}: RecurringConflictsDialogProps) {
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  const handleDelete = async (id: string) => {
    setDeletingIds(prev => new Set(prev).add(id));
    try {
      await onDeleteConflict(id);
      // Il dialog rimane aperto, la lista si aggiorna automaticamente
      // perché conflicts viene passato come prop dal parent
    } finally {
      setDeletingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const remainingConflicts = conflicts.filter(c => !deletingIds.has(c.id));

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <AlertTriangle className="h-6 w-6 text-orange-600 dark:text-orange-500" />
            Conflitti Rilevati nelle Prenotazioni Ricorrenti
          </DialogTitle>
          <DialogDescription className="text-base mt-2">
            Sono state trovate <strong className="text-foreground">{conflicts.length} prenotazioni</strong> esistenti che si sovrappongono
            con le ricorrenze che stai cercando di creare. Puoi cancellarle, modificarle,
            o procedere comunque (verranno saltate).
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[400px] pr-4">
          <div className="space-y-3">
            {remainingConflicts.map((conflict) => (
              <div
                key={conflict.id}
                className="border-2 border-orange-500 dark:border-orange-600 rounded-lg p-4 space-y-2 bg-card shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{conflict.customerName}</span>
                      <Badge variant={
                        conflict.status === 'confirmed' ? 'default' :
                        conflict.status === 'pending' ? 'secondary' :
                        conflict.status === 'completed' ? 'success' :
                        'destructive'
                      }>
                        {conflict.status}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <div>📅 {format(parseISO(conflict.appointmentDate), 'PPP', { locale: it })}</div>
                      <div>🕐 {conflict.appointmentTime}</div>
                      <div>✂️ Servizio ID: {conflict.serviceId}</div>
                      {conflict.customerEmail && (
                        <div>📧 {conflict.customerEmail}</div>
                      )}
                      {conflict.customerPhone && (
                        <div>📱 {conflict.customerPhone}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onEditConflict(conflict);
                        // NON chiudere il dialog - l'utente vuole rimanere qui
                      }}
                      title="Modifica appuntamento"
                      className="cursor-pointer touch-manipulation min-h-[44px] min-w-[44px]"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(conflict.id)}
                      disabled={deletingIds.has(conflict.id)}
                      title="Elimina appuntamento"
                      className="cursor-pointer touch-manipulation min-h-[44px] min-w-[44px]"
                    >
                      {deletingIds.has(conflict.id) ? (
                        <span className="animate-spin">⏳</span>
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {remainingConflicts.length === 0 && conflicts.length > 0 && (
              <div className="text-center py-8 text-muted-foreground">
                ✅ Tutti i conflitti sono stati risolti!
                <br />
                Puoi ora procedere con la creazione delle ricorrenze.
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            <X className="h-4 w-4 mr-2" />
            Annulla Operazione
          </Button>
          
          {remainingConflicts.length === 0 && conflicts.length > 0 ? (
            <Button
              onClick={() => {
                onProceedAnyway();
                onOpenChange(false);
              }}
              className="w-full sm:w-auto"
            >
              Crea Ricorrenze
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                onProceedAnyway();
                onOpenChange(false);
              }}
              className="w-full sm:w-auto"
            >
              Procedi Comunque ({remainingConflicts.length} verranno saltate)
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
