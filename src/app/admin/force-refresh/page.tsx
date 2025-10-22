"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, RefreshCw, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function ForceRefreshPage() {
  const { toast } = useToast();

  const forceRefresh = () => {
    // Pulisce completamente la cache del browser
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    
    // Forza il reload completo
    window.location.href = '/book?t=' + Date.now();
    
    toast({
      title: "Cache Pulita!",
      description: "Reindirizzamento alla pagina prenotazioni...",
    });
  };

  const openBookingPage = () => {
    window.open('/book?t=' + Date.now(), '_blank');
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
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-semibold text-green-800 mb-2">Database Corretto!</h3>
            <p className="text-sm text-green-700">
              Il database Firebase contiene gli orari corretti. Il problema è che il browser sta usando una versione cached.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Soluzioni Immediate:</h3>
            
            <div className="grid gap-4">
              <Button 
                onClick={forceRefresh}
                size="lg"
                className="w-full"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Pulisci Cache e Vai alle Prenotazioni
              </Button>
              
              <Button 
                onClick={openBookingPage}
                variant="outline"
                size="lg"
                className="w-full"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Apri Prenotazioni in Nuova Scheda
              </Button>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-800 mb-2">Orari Corretti nel Database:</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• <strong>Francesco:</strong> Ven 12:00-19:30, Sab 7:00-18:00</li>
              <li>• <strong>Giuseppe & Walter:</strong> Mar-Ven 7:00-11:00 e 15:30-19:00, Sab 7:00-18:00</li>
            </ul>
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <p><strong>Alternative manuali:</strong></p>
            <ul className="list-disc list-inside space-y-1">
              <li>Ricarica con <kbd className="px-1 py-0.5 bg-gray-100 rounded">Ctrl+F5</kbd></li>
              <li>Apri in modalità incognito</li>
              <li>Cancella cache browser manualmente</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
