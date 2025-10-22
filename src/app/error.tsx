'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Application error:', error);
    
    // Auto-reload on ChunkLoadError
    if (error.message.includes('ChunkLoadError') || error.message.includes('Loading chunk')) {
      console.log('ChunkLoadError detected, reloading page...');
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <CardTitle>Qualcosa è andato storto</CardTitle>
          </div>
          <CardDescription>
            Si è verificato un errore durante il caricamento della pagina.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Non preoccuparti, puoi provare a ricaricare la pagina.
          </p>
          <div className="flex gap-2">
            <Button onClick={() => reset()} variant="default">
              Riprova
            </Button>
            <Button onClick={() => window.location.reload()} variant="outline">
              Ricarica Pagina
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
