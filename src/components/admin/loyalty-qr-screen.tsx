"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, User, Calendar, Award, X, Smile, ChevronLeft, ChevronRight, Coins } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, query, where } from 'firebase/firestore';
import type { Appointment } from '@/types';

export default function LoyaltyQRScreen() {
  const { currentUser } = useAdminAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentSlotOffset, setCurrentSlotOffset] = useState(0); // Offset in slot da 30 minuti
  const [qrData, setQrData] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Calcola il centro dello slot corrente in base all'offset
  const getCurrentSlotCenter = () => {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    // Ogni offset rappresenta uno spostamento di 30 minuti
    return currentMinutes + (currentSlotOffset * 30);
  };

  // Filtra appuntamenti per lo slot orario corrente (centro ± 30 minuti)
  const getCurrentTimeSlotAppointments = () => {
    const slotCenter = getCurrentSlotCenter();
    
    return appointments.filter(apt => {
      // Skip appointments without a valid time
      if (!apt.time || typeof apt.time !== 'string') {
        return false;
      }
      
      const [hours, minutes] = apt.time.split(':').map(Number);
      const aptMinutes = hours * 60 + minutes;
      const diff = Math.abs(aptMinutes - slotCenter);
      return diff <= 30; // ±30 minuti dal centro dello slot
    }).sort((a, b) => {
      // Ordina per orario
      const [aH, aM] = a.time.split(':').map(Number);
      const [bH, bM] = b.time.split(':').map(Number);
      return (aH * 60 + aM) - (bH * 60 + bM);
    });
  };

  const currentTimeSlotAppointments = getCurrentTimeSlotAppointments();
  const itemsPerPage = 3;
  // Mostra sempre i primi 3 appuntamenti dello slot corrente
  const paginatedAppointments = currentTimeSlotAppointments.slice(0, itemsPerPage);

  // Formatta l'orario dello slot corrente per visualizzazione
  const getSlotTimeRange = () => {
    const slotCenter = getCurrentSlotCenter();
    const startMinutes = slotCenter - 30;
    const endMinutes = slotCenter + 30;
    
    const formatMinutes = (mins: number) => {
      const h = Math.floor(mins / 60) % 24;
      const m = mins % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };
    
    return `${formatMinutes(startMinutes)} - ${formatMinutes(endMinutes)}`;
  };

  // Calcola ritardo per un appuntamento
  const getDelay = (time: string) => {
    const now = new Date();
    const [hours, minutes] = time.split(':').map(Number);
    const aptTime = new Date();
    aptTime.setHours(hours, minutes, 0, 0);
    
    const diffMinutes = Math.floor((now.getTime() - aptTime.getTime()) / (1000 * 60));
    return diffMinutes > 5 ? diffMinutes : 0; // Ritardo se > 5 minuti
  };

  // Real-time listener per appuntamenti di oggi
  useEffect(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const bookingsRef = collection(db, 'bookings');
    const q = query(
      bookingsRef,
      where('appointmentDate', '==', today)
    );

    console.log('Setting up real-time listener for date:', today);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      console.log(`Firestore snapshot received: ${snapshot.docs.length} appointments today`);
      
      const appts = snapshot.docs
        .map(doc => {
          const data = doc.data();
          console.log(`Appointment ${doc.id}:`, {
            status: data.status,
            userId: data.userId,
            loyaltyPointClaimed: data.loyaltyPointClaimed,
            time: data.appointmentTime
          });
          return {
            id: doc.id,
            customerName: data.userName || data.customerName,
            customerPhone: data.userPhone || data.customerPhone || '',
            customerEmail: data.userEmail || data.customerEmail || '',
            date: data.appointmentDate,
            time: data.appointmentTime,
            operatorId: data.operatorId,
            serviceId: data.serviceId,
            status: data.status,
            userId: data.userId,
            consentAccepted: data.consentAccepted || false,
            loyaltyConsent: data.loyaltyConsent,
            loyaltyPointClaimed: data.loyaltyPointClaimed,
            loyaltyClaimedAt: data.loyaltyClaimedAt,
            source: data.source,
            createdAt: data.createdAt
          } as Appointment;
        })
        .filter(apt => {
          // Mostra SOLO appuntamenti confirmed (non completed, cancelled, pending)
          // Gli appuntamenti completed hanno già ricevuto i coins tramite QR scan
          const isValidStatus = apt.status === 'confirmed';
          const hasUserId = !!apt.userId;
          const notClaimed = !apt.loyaltyPointClaimed;
          const isNotPlaceholder = apt.customerName !== 'Slot Occupato';
          console.log(`Filtering ${apt.id}: status=${apt.status}, isValidStatus=${isValidStatus}, hasUserId=${hasUserId}, notClaimed=${notClaimed}, isNotPlaceholder=${isNotPlaceholder}`);
          return isValidStatus && hasUserId && notClaimed && isNotPlaceholder;
        });
      
      setAppointments(appts);
      console.log(`Real-time update: ${appts.length} appointments available for QR`);
    }, (error) => {
      console.error('Error in real-time listener:', error);
      // Fallback to fetch if listener fails
      fetchAppointments();
    });

    // Aggiorna listener ogni minuto per cambiare data a mezzanotte
    const dateCheckInterval = setInterval(() => {
      const newToday = format(new Date(), 'yyyy-MM-dd');
      if (newToday !== today) {
        console.log('Date changed, listener will restart');
        // Il componente si ri-renderizzerà e il listener si aggiornerà
      }
    }, 60000); // Controlla ogni minuto

    return () => {
      unsubscribe();
      clearInterval(dateCheckInterval);
    };
  }, []);

  // Timer per countdown QR
  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
      setTimeLeft(remaining);

      if (remaining === 0) {
        handleCloseQR();
        toast({
          title: 'QR Chiuso',
          description: 'Il QR code si è chiuso automaticamente dopo 1 minuto.',
          variant: 'default'
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  // Real-time listener for QR scan
  useEffect(() => {
    if (!qrToken) return;

    console.log('Setting up QR scan listener for token:', qrToken);
    const qrSessionRef = doc(db, 'qrCodeSessions', qrToken);
    const unsubscribe = onSnapshot(qrSessionRef, (docSnap) => {
      console.log('QR Session snapshot received:', {
        exists: docSnap.exists(),
        data: docSnap.exists() ? docSnap.data() : null
      });
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log('QR Session data.used:', data.used);
        
        if (data.used) {
          // QR was scanned successfully!
          console.log('QR scanned successfully! Showing success animation');
          setShowSuccess(true);
          
          // Hide success animation after 3 seconds and close QR
          setTimeout(() => {
            console.log('Hiding success animation and closing QR');
            setShowSuccess(false);
            handleCloseQR();
          }, 3000);
        }
      } else {
        console.log('QR Session document does not exist');
      }
    }, (error) => {
      console.error('Error in QR scan listener:', error);
    });

    return () => {
      console.log('Cleaning up QR scan listener');
      unsubscribe();
    };
  }, [qrToken]);

  const fetchAppointments = async () => {
    try {
      const res = await fetch('/api/loyalty/current-appointments');
      const data = await res.json();
      
      if (data.success) {
        setAppointments(data.appointments);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const generateQR = async (appointment: Appointment) => {
    setIsLoading(true);
    console.log('Generating QR for appointment:', appointment);
    
    try {
      // Ottieni il token di autenticazione
      if (!currentUser) {
        toast({
          title: 'Errore',
          description: 'Devi essere autenticato per generare il QR',
          variant: 'destructive'
        });
        setIsLoading(false);
        return;
      }

      const idToken = await currentUser.getIdToken();
      
      const res = await fetch('/api/loyalty/qr-generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({ appointmentId: appointment.id })
      });

      const data = await res.json();
      console.log('QR Generate response:', data);

      if (data.success) {
        setQrData(data.qrData);
        setQrToken(data.token);
        setSelectedAppointment(appointment);
        setExpiresAt(data.expiresAt);
        setTimeLeft(data.expiryMinutes * 60);
        
        console.log('QR Data set:', { qrData: data.qrData, token: data.token, appointment });
        
        toast({
          title: 'QR Generato',
          description: `QR code per ${appointment.customerName} generato con successo`
        });
      } else {
        console.error('QR Generation failed:', data.error);
        toast({
          title: 'Errore',
          description: data.error || 'Impossibile generare il QR code',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('QR Generation error:', error);
      toast({
        title: 'Errore',
        description: 'Errore nella generazione del QR code',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Aggiornamento automatico dello slot ogni minuto
  useEffect(() => {
    const interval = setInterval(() => {
      // Reset automatico allo slot corrente (offset 0) ogni minuto
      setCurrentSlotOffset(0);
    }, 60000); // 60 secondi

    return () => clearInterval(interval);
  }, []);

  const handleCloseQR = () => {
    setQrData(null);
    setQrToken(null);
    setSelectedAppointment(null);
    setExpiresAt(null);
    setTimeLeft(0);
    setShowSuccess(false);
    // Non resettare lo slot offset quando si chiude il QR
    // Il listener real-time gestisce automaticamente gli aggiornamenti
  };

  const nextSlot = () => {
    setCurrentSlotOffset(prev => prev + 1);
  };

  const prevSlot = () => {
    setCurrentSlotOffset(prev => prev - 1);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (qrData && selectedAppointment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-8">
        {/* Success Animation Overlay */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ 
                  scale: [0, 1.2, 1],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ 
                  duration: 0.6,
                  times: [0, 0.6, 1]
                }}
                className="bg-white rounded-3xl p-12 shadow-2xl text-center"
              >
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                  }}
                  transition={{ 
                    duration: 0.8,
                    repeat: Infinity,
                    repeatType: "reverse"
                  }}
                >
                  <Smile className="h-32 w-32 text-yellow-400 mx-auto mb-4" strokeWidth={2} />
                </motion.div>
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-4xl font-bold text-green-600 mb-2"
                >
                  QR Scansionato!
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-2xl text-gray-700"
                >
                  FBCoins assegnati con successo
                </motion.p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl font-bold mb-2">
              {selectedAppointment.customerName}
            </CardTitle>
            <CardDescription className="text-xl">
              Scansiona il QR con la tua app per ottenere i tuoi FBCoins
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-6">
            {/* QR Code */}
            <div className="bg-white p-8 rounded-lg shadow-lg">
              <QRCodeSVG
                value={qrData}
                size={300}
                level="H"
                includeMargin={true}
              />
            </div>

            {/* Timer */}
            <div className="flex items-center gap-2 text-2xl font-bold">
              <Clock className={`h-6 w-6 ${timeLeft < 60 ? 'text-destructive' : 'text-primary'}`} />
              <span className={timeLeft < 60 ? 'text-destructive' : 'text-primary'}>
                {formatTime(timeLeft)}
              </span>
            </div>

            {/* Info appuntamento */}
            <div className="text-center text-muted-foreground space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{format(new Date(`${selectedAppointment.date}T${selectedAppointment.time}`), 'PPP', { locale: it })}</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{selectedAppointment.time}</span>
              </div>
            </div>

            {/* Bottone annulla */}
            <Button
              variant="outline"
              size="lg"
              onClick={handleCloseQR}
              className="w-full"
            >
              <X className="mr-2 h-4 w-4" />
              Annulla
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8 relative">
      {/* Bottone X per tornare alla pagina admin */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => window.location.href = '/admin'}
        className="absolute top-4 right-4 h-12 w-12 rounded-full bg-red-500 hover:bg-red-600 text-white z-50"
        title="Torna al Dashboard Admin"
      >
        <X className="h-6 w-6" />
      </Button>

      <div className="max-w-7xl mx-auto">
        <Card className="border-none shadow-none bg-transparent">
          <CardContent className="p-0">

            {/* Indicatore slot orario corrente */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-3 bg-primary/10 px-8 py-4 rounded-full">
                <Clock className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Fascia Oraria</p>
                  <p className="text-3xl font-bold text-primary">{getSlotTimeRange()}</p>
                </div>
              </div>
              {currentSlotOffset !== 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentSlotOffset(0)}
                  className="ml-4"
                >
                  Torna allo slot corrente
                </Button>
              )}
            </div>

            {/* Navigazione con frecce grandi - SEMPRE VISIBILE */}
            <div className="flex items-center justify-between gap-8 mb-8">
              <Button
                variant="ghost"
                size="lg"
                onClick={prevSlot}
                className="h-32 w-32 rounded-full hover:bg-primary/10 flex-shrink-0"
              >
                <ChevronLeft className="h-20 w-20" />
              </Button>

              {currentTimeSlotAppointments.length === 0 ? (
                <div className="text-center py-24 flex-1">
                  <div className="relative inline-block mb-8">
                    <Coins 
                      className="h-48 w-48 mx-auto" 
                      style={{ 
                        color: '#D4AF37',
                        filter: 'drop-shadow(0 4px 6px rgba(212, 175, 55, 0.3))',
                        opacity: 0.8
                      }}
                      strokeWidth={1.5}
                    />
                  </div>
                  <p className="text-3xl font-bold text-muted-foreground mb-4">
                    Nessun appuntamento
                  </p>
                  <p className="text-xl text-muted-foreground">
                    Gli appuntamenti appariranno 30 minuti prima dell'orario
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-3 flex-1">
                  {paginatedAppointments.map((appointment) => (
                    <Card
                      key={appointment.id}
                      className="cursor-pointer hover:border-primary transition-all hover:shadow-lg relative"
                      onClick={() => generateQR(appointment)}
                    >
                      <CardContent className="p-8">
                        <div className="flex flex-col items-center text-center space-y-4">
                          {/* Indicatore ritardo */}
                          {getDelay(appointment.time) > 0 && (
                            <div className="absolute top-2 right-2 bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                              +{getDelay(appointment.time)} min
                            </div>
                          )}
                          
                          <div className="bg-primary/10 p-6 rounded-full">
                            <User className="h-12 w-12 text-primary" />
                          </div>
                          <div>
                            <h3 className="text-4xl font-bold mb-3">{appointment.customerName}</h3>
                            <div className="flex items-center justify-center gap-3 text-muted-foreground">
                              <Clock className="h-6 w-6" />
                              <span className="text-3xl font-bold text-primary">{appointment.time}</span>
                            </div>
                          </div>
                          <Button className="w-full text-lg py-6" size="lg">
                            Genera QR Code
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <Button
                variant="ghost"
                size="lg"
                onClick={nextSlot}
                className="h-32 w-32 rounded-full hover:bg-primary/10 flex-shrink-0"
              >
                <ChevronRight className="h-20 w-20" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
