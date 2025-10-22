"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function ClearCachePage() {
  const { toast } = useToast();

  const clearCache = () => {
    // Forza il refresh della pagina per pulire la cache
    window.location.reload();
    
    toast({
      title: "Cache Pulita!",
      description: "La pagina verrà ricaricata per pulire la cache.",
    });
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
          <CardTitle>Pulisci Cache Orari</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-800 mb-2">Problema:</h3>
            <p className="text-sm text-blue-700">
              Gli orari sono stati aggiornati nel database ma il sito mostra ancora quelli vecchi a causa della cache.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Soluzioni:</h3>
            
            <div className="grid gap-4">
              <Button 
                onClick={clearCache}
                size="lg"
                className="w-full"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Pulisci Cache e Ricarica Pagina
              </Button>
              
              <div className="text-sm text-muted-foreground space-y-2">
                <p><strong>Oppure prova manualmente:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Ricarica la pagina con Ctrl+F5 (hard refresh)</li>
                  <li>Apri il sito in una finestra incognito</li>
                  <li>Cancella la cache del browser</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
