"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Database, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function DebugDatabasePage() {
  const { toast } = useToast();
  const [isChecking, setIsChecking] = useState(false);
  const [databaseData, setDatabaseData] = useState<any>(null);

  const checkDatabase = async () => {
    setIsChecking(true);
    try {
      const response = await fetch('/api/admin/check-database');
      const data = await response.json();
      
      setDatabaseData(data);
      
      if (data.success) {
        toast({
          title: "Database Controllato",
          description: `Trovati ${data.count} barbieri nel database`,
        });
      }
    } catch (error) {
      toast({
        title: "Errore",
        description: "Errore nel controllo database",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const forceUpdateDatabase = async () => {
    setIsChecking(true);
    try {
      // Prima aggiorna Giuseppe
      await fetch('/api/admin/update-firebase-hours', { method: 'POST' });
      
      // Poi ricontrolla
      await checkDatabase();
      
      toast({
        title: "Database Aggiornato",
        description: "Orari forzati nel database Firebase",
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Errore nell'aggiornamento forzato",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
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
          <CardTitle>Debug Database Firebase</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4">
            <Button 
              onClick={checkDatabase}
              disabled={isChecking}
              size="lg"
              className="w-full"
            >
              {isChecking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Controllo in corso...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Controlla Stato Database
                </>
              )}
            </Button>
            
            <Button 
              onClick={forceUpdateDatabase}
              disabled={isChecking}
              variant="destructive"
              size="lg"
              className="w-full"
            >
              Forza Aggiornamento Database
            </Button>
          </div>

          {databaseData && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold mb-4">Dati nel Database:</h3>
              <pre className="text-sm overflow-auto max-h-96 bg-background p-4 rounded border">
                {JSON.stringify(databaseData, null, 2)}
              </pre>
            </div>
          )}

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-800 mb-2">Problema:</h3>
            <p className="text-sm text-yellow-700">
              Anche dopo Ctrl+F5 e riavvio, Giuseppe e Walter mostrano ancora orari sbagliati. 
              Controlliamo cosa c'è effettivamente nel database Firebase.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
