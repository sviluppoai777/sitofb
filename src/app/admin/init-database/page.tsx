"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Database, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function InitDatabasePage() {
  const { toast } = useToast();
  const [isInitializing, setIsInitializing] = useState(false);

  const initializeDatabase = async () => {
    setIsInitializing(true);
    try {
      const response = await fetch('/api/admin/init-database', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Errore durante l\'inizializzazione del database');
      }

      const result = await response.json();
      
      toast({
        title: "Database Inizializzato!",
        description: "Barbieri e servizi sono stati aggiunti al database Firebase.",
      });

      // Reindirizza alla pagina prenotazioni dopo 2 secondi
      setTimeout(() => {
        window.location.href = '/book';
      }, 2000);

    } catch (error) {
      console.error('Errore:', error);
      toast({
        title: "Errore",
        description: error instanceof Error ? error.message : "Si è verificato un errore durante l'inizializzazione.",
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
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
          <CardTitle>Inizializza Database Firebase</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-800 mb-2">Problema Identificato:</h3>
            <p className="text-sm text-yellow-700">
              Il database Firebase è vuoto. Il sistema di prenotazione non trova barbieri e quindi non mostra orari disponibili.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Soluzione:</h3>
            <p className="text-sm text-muted-foreground">
              Questo pulsante popolerà il database Firebase con i barbieri Francesco, Giuseppe e Walter e i loro orari aggiornati.
            </p>
            
            <Button 
              onClick={initializeDatabase}
              disabled={isInitializing}
              size="lg"
              className="w-full"
            >
              {isInitializing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Inizializzazione in corso...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Inizializza Database con Barbieri
                </>
              )}
            </Button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-800 mb-2">Cosa verrà creato:</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• <strong>Francesco:</strong> Mar-Ven 12:00-19:30, Sab 7:00-18:00</li>
              <li>• <strong>Giuseppe:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Walter:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Servizi:</strong> Taglio Capelli, Modellatura Barba, Combo taglio+barba</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
