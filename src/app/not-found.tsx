import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home, Calendar, Scissors } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20">
      <div className="max-w-md w-full mx-auto text-center px-6">
        <div className="mb-8">
          <Scissors className="h-16 w-16 text-primary mx-auto mb-4" />
          <h1 className="text-6xl font-bold text-primary mb-2">404</h1>
          <h2 className="text-2xl font-title font-semibold text-foreground mb-4">
            Pagina Non Trovata
          </h2>
          <p className="text-muted-foreground mb-8">
            Ops! La pagina che stai cercando non esiste. Forse è stata spostata o l'URL non è corretto.
          </p>
        </div>
        
        <div className="space-y-4">
          <Button asChild className="w-full" size="lg">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Torna alla Home
            </Link>
          </Button>
          
          <Button asChild variant="outline" className="w-full" size="lg">
            <Link href="/book">
              <Calendar className="mr-2 h-4 w-4" />
              Prenota Appuntamento
            </Link>
          </Button>
        </div>
        
        <div className="mt-8 pt-8 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Hai bisogno di aiuto? <Link href="/contact" className="text-primary hover:underline">Contattaci</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
