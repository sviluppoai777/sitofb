"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, User, Calendar, Award, RefreshCw, X, Smile } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, query, where } from 'firebase/firestore';
import type { Appointment } from '@/types';

export default function LoyaltyQRScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [qrData, setQrData] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Filtra appuntamenti per fascia oraria (ora corrente ± 30 minuti)
  const getCurrentTimeSlotAppointments = () => {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    return appointments.filter(apt => {
      const [hours, minutes] = apt.appointmentTime.split(':').map(Number);
      const aptMinutes = hours * 60 + minutes;
      const diff = Math.abs(aptMinutes - currentMinutes);
      return diff <= 30; // ±30 minuti
    });
  };

  const currentTimeSlotAppointments = getCurrentTimeSlotAppointments();
  const itemsPerPage = 3;
  const totalPages = Math.ceil(currentTimeSlotAppointments.length / itemsPerPage);
  const paginatedAppointments = currentTimeSlotAppointments.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage
  );

  // Calcola ritardo per un appuntamento
  const getDelay = (appointmentTime: string) => {
    const now = new Date();
    const [hours, minutes] = appointmentTime.split(':').map(Number);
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
            ...data
          } as Appointment;
        })
        .filter(apt => {
          // Mostra solo appuntamenti confirmed (non completed, cancelled, pending)
          // E che non hanno ancora il punto rivendicato
          const isConfirmed = apt.status === 'confirmed';
          const hasUserId = !!apt.userId;
          const notClaimed = !apt.loyaltyPointClaimed;
          console.log(`Filtering ${apt.id}: isConfirmed=${isConfirmed}, hasUserId=${hasUserId}, notClaimed=${notClaimed}`);
          return isConfirmed && hasUserId && notClaimed;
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

    const qrSessionRef = doc(db, 'qrCodeSessions', qrToken);
    const unsubscribe = onSnapshot(qrSessionRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.used) {
          // QR was scanned successfully!
          setShowSuccess(true);
          
          // Hide success animation after 3 seconds and close QR
          setTimeout(() => {
            setShowSuccess(false);
            handleCloseQR();
          }, 3000);
        }
      }
    });

    return () => unsubscribe();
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
      const res = await fetch('/api/loyalty/qr-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
          description: `QR code per ${appointment.userName} generato con successo`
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

  const handleCloseQR = () => {
    setQrData(null);
    setQrToken(null);
    setSelectedAppointment(null);
    setExpiresAt(null);
    setTimeLeft(0);
    setShowSuccess(false);
    setCurrentPage(0);
    fetchAppointments(); // Refresh lista
  };

  const nextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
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
                  Punto fedeltà assegnato con successo
                </motion.p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl font-bold mb-2">
              {selectedAppointment.userName}
            </CardTitle>
            <CardDescription className="text-xl">
              Scansiona il QR con la tua app per ottenere il punto fedeltà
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
                <span>{format(new Date(`${selectedAppointment.appointmentDate}T${selectedAppointment.appointmentTime}`), 'PPP', { locale: it })}</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{selectedAppointment.appointmentTime}</span>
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
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl font-bold flex items-center gap-2">
                  <Award className="h-8 w-8 text-primary" />
                  Punti Fedeltà - QR Check-in
                </CardTitle>
                <CardDescription className="text-lg mt-2">
                  Clicca sul nome del cliente per generare il QR code
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={fetchAppointments}
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Aggiorna
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Info fascia oraria */}
            <div className="mb-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  <span className="text-lg font-semibold">
                    Fascia Oraria: {format(new Date(), 'HH:mm')} (±30 min)
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {currentTimeSlotAppointments.length} appuntamenti in questa fascia
                </div>
              </div>
            </div>

            {currentTimeSlotAppointments.length === 0 ? (
              <div className="text-center py-12">
                <Award className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-xl text-muted-foreground mb-2">
                  Nessun appuntamento in questa fascia oraria
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Gli appuntamenti appariranno automaticamente 30 minuti prima dell'orario
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  {paginatedAppointments.map((appointment) => (
                  <Card
                    key={appointment.id}
                    className="cursor-pointer hover:border-primary transition-all hover:shadow-lg relative"
                    onClick={() => generateQR(appointment)}
                  >
                    <CardContent className="p-8">
                      <div className="flex flex-col items-center text-center space-y-4">
                        {/* Indicatore ritardo */}
                        {getDelay(appointment.appointmentTime) > 0 && (
                          <div className="absolute top-2 right-2 bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                            +{getDelay(appointment.appointmentTime)} min
                          </div>
                        )}
                        
                        <div className="bg-primary/10 p-6 rounded-full">
                          <User className="h-12 w-12 text-primary" />
                        </div>
                        <div>
                          <h3 className="text-4xl font-bold mb-3">{appointment.userName}</h3>
                          <div className="flex items-center justify-center gap-3 text-muted-foreground">
                            <Clock className="h-6 w-6" />
                            <span className="text-3xl font-bold text-primary">{appointment.appointmentTime}</span>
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

                {/* Paginazione */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-6 mt-8">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={prevPage}
                      disabled={currentPage === 0}
                      className="w-40 text-lg"
                    >
                      ← Precedenti
                    </Button>
                    <div className="text-center">
                      <span className="text-lg font-semibold">
                        {currentPage + 1} / {totalPages}
                      </span>
                      <p className="text-sm text-muted-foreground">
                        {currentTimeSlotAppointments.length} in questa fascia
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={nextPage}
                      disabled={currentPage === totalPages - 1}
                      className="w-40 text-lg"
                    >
                      Successivi →
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
