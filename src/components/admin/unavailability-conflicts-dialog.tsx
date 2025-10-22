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
import { AlertTriangle, Trash2, Edit, X, Calendar } from 'lucide-react';
import type { Booking, UnavailabilityPeriod } from '@/types';

interface UnavailabilityConflictsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  conflicts: Booking[];
  unavailabilityPeriod: UnavailabilityPeriod | null;
  barberName: string;
  onDeleteConflict: (id: string) => Promise<void>;
  onEditConflict: (booking: Booking) => void;
  onProceedAnyway: () => void;
  onCancel: () => void;
}

export function UnavailabilityConflictsDialog({
  isOpen,
  onOpenChange,
  conflicts,
  unavailabilityPeriod,
  barberName,
  onDeleteConflict,
  onEditConflict,
  onProceedAnyway,
  onCancel,
}: UnavailabilityConflictsDialogProps) {
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  const handleDelete = async (id: string) => {
    setDeletingIds(prev => new Set(prev).add(id));
    try {
      await onDeleteConflict(id);
    } finally {
      setDeletingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const remainingConflicts = conflicts.filter(c => !deletingIds.has(c.id));

  const formatPeriod = () => {
    if (!unavailabilityPeriod) return '';
    
    const startDate = format(parseISO(unavailabilityPeriod.start), 'PPP', { locale: it });
    const endDate = format(parseISO(unavailabilityPeriod.end), 'PPP', { locale: it });
    
    let periodStr = startDate === endDate ? startDate : `${startDate} - ${endDate}`;
    
    if (unavailabilityPeriod.startTime && unavailabilityPeriod.endTime) {
      periodStr += ` (${unavailabilityPeriod.startTime} - ${unavailabilityPeriod.endTime})`;
    }
    
    return periodStr;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <AlertTriangle className="h-6 w-6 text-orange-600 dark:text-orange-500" />
            Conflitti con Prenotazioni Esistenti
          </DialogTitle>
          <DialogDescription className="space-y-2 text-base mt-2">
            <div>
              Impossibile impostare l'indisponibilità per <strong className="text-foreground">{barberName}</strong>.
            </div>
            <div className="flex items-center gap-2 text-sm bg-muted p-3 rounded-md border">
              <Calendar className="h-5 w-5 text-orange-600 dark:text-orange-500" />
              <span className="font-semibold">{formatPeriod()}</span>
            </div>
            <div>
              Sono state trovate <strong className="text-foreground">{conflicts.length} prenotazioni</strong> che si sovrappongono
              con questo periodo. Puoi cancellarle, modificarle, o annullare l'operazione.
            </div>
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
                      <span className="font-semibold">{conflict.userName}</span>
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
                      {conflict.userEmail && (
                        <div>📧 {conflict.userEmail}</div>
                      )}
                      {conflict.userPhone && (
                        <div>📱 {conflict.userPhone}</div>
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
                        onOpenChange(false);
                      }}
                      title="Modifica prenotazione"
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
                      title="Cancella prenotazione"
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
                Puoi ora procedere con l'impostazione dell'indisponibilità.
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
            Annulla
          </Button>
          
          {remainingConflicts.length === 0 && conflicts.length > 0 ? (
            <Button
              onClick={() => {
                onProceedAnyway();
                onOpenChange(false);
              }}
              className="w-full sm:w-auto"
            >
              Imposta Indisponibilità
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                onProceedAnyway();
                onOpenChange(false);
              }}
              className="w-full sm:w-auto"
              disabled
              title="Risolvi prima tutti i conflitti"
            >
              Impossibile Procedere ({remainingConflicts.length} conflitti)
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
