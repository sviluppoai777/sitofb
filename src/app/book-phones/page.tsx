"use client";

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type BarberInfo = {
  id: string;
  name: string;
  phone: string; // E.164 o locale, useremo tel:
};

export default function BookPhonesPage() {
  // Elenco numeri – modifica qui se necessario
  const barbers = useMemo<BarberInfo[]>(
    () => [
      { id: 'op1', name: 'Francesco', phone: '+39 333 111 2222' },
      { id: 'op2', name: 'Giuseppe', phone: '+39 333 123 4567' },
      { id: 'op3', name: 'Walter', phone: '+39 333 987 6543' },
    ],
    []
  );

  return (
    <div className="container mx-auto px-4 py-8 flex justify-center items-start">
      <Card className="w-full max-w-2xl shadow-lg my-8">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold tracking-tight font-title">Contatta il tuo Barbiere</CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Chiama direttamente per fissare l'appuntamento.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium">Tutti i contatti</p>
              <ul className="space-y-2">
                {barbers.map((b) => (
                  <li key={b.id} className="flex items-center justify-between rounded-md border p-3">
                    <div>
                      <p className="font-medium">{b.name}</p>
                      <a href={`tel:${b.phone.replace(/\s/g, '')}`} className="text-sm text-muted-foreground underline">
                        {b.phone}
                      </a>
                    </div>
                    <Button asChild>
                      <a href={`tel:${b.phone.replace(/\s/g, '')}`}>Chiama</a>
                    </Button>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-muted-foreground">
              Nota: la prenotazione online è momentaneamente sospesa. Per favore contatta direttamente il barbiere per fissare data e ora.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
