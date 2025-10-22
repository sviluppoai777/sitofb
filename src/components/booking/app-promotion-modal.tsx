"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Smartphone, QrCode } from 'lucide-react';

interface AppPromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinueOnWeb: () => void;
}

export default function AppPromotionModal({ isOpen, onClose, onContinueOnWeb }: AppPromotionModalProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Detect if user is on mobile device
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      const mobileKeywords = ['android', 'iphone', 'ipad', 'ipod', 'blackberry', 'windows phone'];
      return mobileKeywords.some(keyword => userAgent.includes(keyword)) || window.innerWidth < 768;
    };
    
    setIsMobile(checkMobile());
  }, []);

  const appUrl = 'https://taglio-corto-pfchj.web.app';

  const handleDownloadApp = () => {
    window.open(appUrl, '_blank');
  };

  const handleContinue = () => {
    onContinueOnWeb();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-title text-center">
            Vantaggi Esclusivi con la Nostra App! 🎉
          </DialogTitle>
          <DialogDescription className="text-center text-base pt-2">
            Scarica l'applicazione mobile di Taglio Corto per accedere a funzionalità esclusive e un'esperienza di prenotazione ancora più veloce!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Benefits List */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <h3 className="font-semibold text-sm text-primary mb-3">✨ Vantaggi dell'App:</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Prenotazioni più veloci e intuitive</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Notifiche push per conferme e promemoria</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Storico completo dei tuoi appuntamenti</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Accesso rapido ai tuoi dati salvati</span>
              </li>
            </ul>
          </div>

          {/* Mobile: Download Button */}
          {isMobile ? (
            <div className="flex flex-col items-center space-y-3">
              <Button 
                onClick={handleDownloadApp}
                size="lg"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Smartphone className="mr-2 h-5 w-5" />
                Scarica l'Applicazione
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Verrai reindirizzato alla nostra app mobile
              </p>
            </div>
          ) : (
            /* Desktop: QR Code */
            <div className="flex flex-col items-center space-y-3">
              <div className="bg-white p-4 rounded-lg border-2 border-primary/20">
                <div className="w-48 h-48 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(appUrl)}`}
                    alt="QR Code per scaricare l'app"
                    width={200}
                    height={200}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <QrCode className="h-4 w-4" />
                <span>Scansiona il QR code con il tuo smartphone</span>
              </div>
            </div>
          )}

          {/* Continue on Web Button */}
          <div className="pt-2 border-t">
            <Button 
              onClick={handleContinue}
              variant="outline"
              size="lg"
              className="w-full"
            >
              Continua la Prenotazione sul Sito
            </Button>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Puoi sempre scaricare l'app in seguito
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
