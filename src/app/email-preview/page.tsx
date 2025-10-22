"use client";

import { useState } from 'react';
import BookingConfirmationEmail from '@/components/emails/booking-confirmation-email';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function EmailPreviewPage() {
  const [customerName, setCustomerName] = useState('Davide');
  const [bookingDate, setBookingDate] = useState('23 ottobre 2025');
  const [bookingTime, setBookingTime] = useState('07:30');
  const [barberName, setBarberName] = useState('Giuseppe');
  const [serviceName, setServiceName] = useState('Taglio Capelli');

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Preview Email Prenotazione</h1>
        <p className="text-muted-foreground">
          Modifica i valori qui sotto per vedere come appare l'email
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form di controllo */}
        <Card>
          <CardHeader>
            <CardTitle>Parametri Email</CardTitle>
            <CardDescription>
              Modifica i valori per vedere l'anteprima aggiornata
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">Nome Cliente</Label>
              <Input
                id="customerName"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Mario Rossi"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="serviceName">Servizio</Label>
              <Input
                id="serviceName"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="Taglio Capelli"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="barberName">Barbiere</Label>
              <Input
                id="barberName"
                value={barberName}
                onChange={(e) => setBarberName(e.target.value)}
                placeholder="Giuseppe"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bookingDate">Data</Label>
              <Input
                id="bookingDate"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                placeholder="23 ottobre 2025"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bookingTime">Ora</Label>
              <Input
                id="bookingTime"
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                placeholder="07:30"
              />
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">
                Per modificare il template dell'email, edita il file:
              </p>
              <code className="text-xs bg-muted p-2 rounded block break-all">
                src/components/emails/booking-confirmation-email.tsx
              </code>
            </div>
          </CardContent>
        </Card>

        {/* Preview dell'email */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Anteprima Email</CardTitle>
              <CardDescription>
                Come apparirà l'email al cliente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                <BookingConfirmationEmail
                  customerName={customerName}
                  bookingDate={bookingDate}
                  bookingTime={bookingTime}
                  barberName={barberName}
                  serviceName={serviceName}
                  logoUrl="http://localhost:3000/logo.png"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
