"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Clock, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function FixHoursPage() {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  const fixHours = async () => {
    setIsUpdating(true);
    try {
      const response = await fetch('/api/admin/update-firebase-hours', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Errore durante l\'aggiornamento degli orari');
      }

      const result = await response.json();
      
      toast({
        title: "Orari Corretti!",
        description: "Giuseppe e Walter ora hanno gli orari pomeridiani 15:30-19:00",
      });

      // Reindirizza alla pagina prenotazioni dopo 2 secondi
      setTimeout(() => {
        window.location.href = '/book?t=' + Date.now();
      }, 2000);

    } catch (error) {
      console.error('Errore:', error);
      toast({
        title: "Errore",
        description: error instanceof Error ? error.message : "Si è verificato un errore durante l'aggiornamento.",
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
          <CardTitle>Correggi Orari Pomeridiani</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="font-semibold text-red-800 mb-2">Problema Identificato:</h3>
            <p className="text-sm text-red-700">
              Giuseppe e Walter hanno solo gli orari mattutini (7:00-11:00) ma mancano quelli pomeridiani (15:30-19:00).
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Correzione Automatica:</h3>
            
            <Button 
              onClick={fixHours}
              disabled={isUpdating}
              size="lg"
              className="w-full"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Correzione in corso...
                </>
              ) : (
                <>
                  <Clock className="mr-2 h-4 w-4" />
                  Correggi Orari Pomeridiani
                </>
              )}
            </Button>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-semibold text-green-800 mb-2">Dopo la correzione:</h3>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• <strong>Giuseppe:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Walter:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Francesco:</strong> Mar-Ven 12:00-19:30, Sab 7:00-18:00</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
