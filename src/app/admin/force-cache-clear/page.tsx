"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, RefreshCw, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function ForceCacheClearPage() {
  const { toast } = useToast();

  const clearAllCache = () => {
    // Pulisce localStorage
    localStorage.clear();
    
    // Pulisce sessionStorage
    sessionStorage.clear();
    
    // Pulisce cache del browser se disponibile
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    
    // Forza reload completo con timestamp per bypassare cache
    const timestamp = Date.now();
    window.location.href = `/book?nocache=${timestamp}`;
    
    toast({
      title: "Cache Completamente Pulita!",
      description: "Reindirizzamento con cache bypassata...",
    });
  };

  const openFreshBooking = () => {
    const timestamp = Date.now();
    window.open(`/book?fresh=${timestamp}`, '_blank');
  };

  const hardReload = () => {
    window.location.reload();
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
          <CardTitle>Forza Aggiornamento Orari</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-800 mb-2">Orari Aggiornati nel Database!</h3>
            <p className="text-sm text-blue-700">
              Gli orari sono stati corretti nel database Firebase, ma il browser sta mostrando la versione cached.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Soluzioni Immediate:</h3>
            
            <div className="grid gap-4">
              <Button 
                onClick={clearAllCache}
                size="lg"
                className="w-full"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Pulisci Tutta la Cache e Vai a Prenotazioni
              </Button>
              
              <Button 
                onClick={openFreshBooking}
                variant="outline"
                size="lg"
                className="w-full"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Apri Prenotazioni in Nuova Scheda (Fresh)
              </Button>

              <Button 
                onClick={hardReload}
                variant="secondary"
                size="lg"
                className="w-full"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Hard Reload Pagina Corrente
              </Button>
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-semibold text-green-800 mb-2">Orari Corretti (ora nel database):</h3>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• <strong>Giuseppe:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Walter:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
              <li>• <strong>Francesco:</strong> Mar-Ven 12:00-19:30, Sab 7:00-18:00</li>
            </ul>
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <p><strong>Alternative manuali:</strong></p>
            <ul className="list-disc list-inside space-y-1">
              <li>Premi <kbd className="px-1 py-0.5 bg-gray-100 rounded">Ctrl+Shift+R</kbd> per hard refresh</li>
              <li>Apri <kbd className="px-1 py-0.5 bg-gray-100 rounded">Ctrl+Shift+N</kbd> modalità incognito</li>
              <li>F12 → Network → tasto destro su Reload → "Empty Cache and Hard Reload"</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
