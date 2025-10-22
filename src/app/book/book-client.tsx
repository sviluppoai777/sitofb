"use client";

import { Suspense, useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import BookingForm from '@/components/booking/booking-form';
import AppPromotionModal from '@/components/booking/app-promotion-modal';
import { Loader2 } from 'lucide-react';

const queryClient = new QueryClient();

const LoadingFallback = () => (
  <div className="flex flex-col min-h-screen items-center justify-center p-4">
    <Loader2 className="h-12 w-12 animate-spin text-primary" />
    <p className="mt-4 text-muted-foreground">Caricamento sistema prenotazioni...</p>
  </div>
);

function BookingPageContent() {
  const [showAppPromotion, setShowAppPromotion] = useState(false);
  const [canShowBookingForm, setCanShowBookingForm] = useState(false);

  useEffect(() => {
    // Show promotion modal every time user visits the booking page
    const timer = setTimeout(() => {
      setShowAppPromotion(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const handleClosePromotion = () => {
    setShowAppPromotion(false);
  };

  const handleContinueOnWeb = () => {
    setCanShowBookingForm(true);
  };

  return (
    <>
      <AppPromotionModal
        isOpen={showAppPromotion}
        onClose={handleClosePromotion}
        onContinueOnWeb={handleContinueOnWeb}
      />
      
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-title">Prenota il Tuo Appuntamento</CardTitle>
            <CardDescription className="text-lg">
              Scegli il servizio, il barbiere e l'orario che preferisci. Ti ricontatteremo per confermare.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canShowBookingForm || !showAppPromotion ? (
              <Suspense fallback={<LoadingFallback />}>
                <BookingForm />
              </Suspense>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="mt-4 text-sm text-muted-foreground">Preparazione...</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export default function BookPageClient() {
  return (
    <QueryClientProvider client={queryClient}>
      <BookingPageContent />
    </QueryClientProvider>
  );
}
