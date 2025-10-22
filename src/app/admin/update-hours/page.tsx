"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function UpdateHoursPage() {
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  const newWorkingHours = {
    // Francesco (op1)
    op1: {
      tuesday: { start: "12:00", end: "19:30" },
      wednesday: { start: "12:00", end: "19:30" },
      thursday: { start: "12:00", end: "19:30" },
      friday: { start: "12:00", end: "19:30" },
      saturday: { start: "07:00", end: "18:00" },
    },
    // Giuseppe (op2)
    op2: {
      tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    },
    // Walter (op3)
    op3: {
      tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    }
  };

  const updateBarberHours = async () => {
    setIsUpdating(true);
    try {
      const { updateBarberHours: updateHours } = await import('@/lib/updateBarberHours');
      await updateHours();
      
      // Pulisci la cache per forzare il refresh
      if (typeof window !== 'undefined') {
        // Forza il refresh della pagina per vedere i nuovi orari
        setTimeout(() => {
          window.location.href = '/book';
        }, 1500);
      }
      
      toast({
        title: "Orari Aggiornati!",
        description: "Gli orari sono stati aggiornati. Reindirizzamento alla pagina prenotazioni...",
      });
    } catch (error) {
      console.error('Errore durante l\'aggiornamento:', error);
      toast({
        title: "Errore",
        description: error instanceof Error ? error.message : "Si è verificato un errore durante l'aggiornamento degli orari.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex justify-start">
        <Button variant="outline" asChild>
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Torna alla Dashboard
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Aggiorna Orari Barbieri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Walter</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>7:00 - 11:00, 15:30 - 19:00</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Giuseppe</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>7:00 - 11:00, 15:30 - 19:00</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Francesco</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>12:00 - 19:30</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="pt-4">
            <Button 
              onClick={updateBarberHours} 
              disabled={isUpdating}
              size="lg"
              className="w-full md:w-auto"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Aggiornamento in corso...
                </>
              ) : (
                'Aggiorna Orari nel Database'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
