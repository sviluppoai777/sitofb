
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';


import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { Barber, Service, AppointmentSlot, Booking } from '@/types';
import { getBarbers, getServices, addBooking } from '@/lib/firebaseService';
import { getOccupiedSlots } from '@/lib/cloudFunctions';
import { saveUserConsent } from '@/lib/usersConsents';
import { format, getDay, startOfDay, setHours, setMinutes, isBefore, isEqual, addMinutes, parseISO, isWithinInterval, isAfter } from 'date-fns';
import { auth } from '@/lib/firebase';
import { it } from 'date-fns/locale';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { mockServices } from "@/data/mock-data";
import { getSlotsNeededForService } from '@/lib/utils';


const bookingFormSchema = z.object({
  operatorId: z.string().min(1, "Seleziona un barbiere"),
  serviceId: z.string().min(1, "Seleziona un servizio"),
  date: z.date({ required_error: "Seleziona una data" }),
  time: z.string().min(1, "Seleziona un orario"),
  customerName: z.string()
    .min(2, "Il nome deve contenere almeno 2 caratteri.")
    .max(50, "Nome troppo lungo.")
    .regex(/^[a-zA-ZàáâäãåąčćęèéêëėįìíîïłńòóôöõøùúûüųūÿýżźñçčšžÀÁÂÄÃÅĄĆČĖĘÈÉÊËĖĮÌÍÎÏŁŃÒÓÔÖÕØÙÚÛÜŲŪŸÝŻŹÑßÇŒÆČŠŽ∂ð ,.'-]+$/u,
           "Nome non valido. Usa solo lettere, spazi e ', . -"),
  customerPhone: z.string()
    .regex(/^(?:\+39\s?)?(?:(?:3[0-9]{2})|(?:0\d{1,4}))\s?\d{6,8}$/,
           "Numero di telefono non valido. Esempio: +39 333 1234567 oppure 061234567 per i fissi."),
  customerEmail: z.string().min(1, "L'email è richiesta.").email("Email non valida."),
  consentAccepted: z.boolean().refine(val => val === true, "Devi accettare la Privacy Policy e i T&C per procedere."),
  marketingConsent: z.boolean().optional(),
  profilingConsent: z.boolean().optional(),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

const generateTimeSlots = (startTimeStr: string, endTimeStr: string, intervalMinutes: number, date: Date): AppointmentSlot[] => {
  const slots: AppointmentSlot[] = [];
  let currentTime = setMinutes(setHours(startOfDay(date), parseInt(startTimeStr.split(':')[0])), parseInt(startTimeStr.split(':')[1]));
  const endTimeDate = setMinutes(setHours(startOfDay(date), parseInt(endTimeStr.split(':')[0])), parseInt(endTimeStr.split(':')[1]));

  while (isBefore(currentTime, endTimeDate)) {
    slots.push({ time: format(currentTime, 'HH:mm'), isAvailable: true });
    currentTime = addMinutes(currentTime, intervalMinutes);
  }
  return slots;
};

function BookingFormComponent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const currentUser = auth.currentUser; // Get current authenticated user (optional for booking)
  
  
  const { data: barbers = [], isLoading: isLoadingBarbers } = useQuery<Barber[]>({ queryKey: ['barbers'], queryFn: getBarbers });
  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({ queryKey: ['services'], queryFn: getServices });
  // Merge Firestore services with mocks to guarantee canonical serv1..serv4 are present
  const mergedServices: Service[] = useMemo(() => {
    const requiredServiceIds = ['serv1', 'serv2', 'serv3', 'serv4'];
    const missingIds = requiredServiceIds.filter(id => !services.some(s => s.id === id));
    const backfill = mockServices.filter(s => missingIds.includes(s.id));
    return (services && services.length > 0) ? [...services, ...backfill] : mockServices;
  }, [services]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      operatorId: "",
      serviceId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      time: "",
      consentAccepted: false,
      marketingConsent: false,
      profilingConsent: false,
    },
  });
  
  

  const barberIdFromQuery = searchParams.get('barberId');
  const serviceIdFromQuery = searchParams.get('serviceId');
  const selectedOperatorId = form.watch("operatorId");
  const selectedDate = form.watch("date");
  const selectedServiceId = form.watch("serviceId");

  useEffect(() => {
    if (barberIdFromQuery && barbers.some(b => b.id === barberIdFromQuery)) {
      const current = form.getValues('operatorId');
      if (current !== barberIdFromQuery) {
        form.setValue('operatorId', barberIdFromQuery);
      }
    }
    if (serviceIdFromQuery && mergedServices.some(s => s.id === serviceIdFromQuery)) {
      const currentService = form.getValues('serviceId');
      if (currentService !== serviceIdFromQuery) {
        form.setValue('serviceId', serviceIdFromQuery);
      }
    }
  }, [barberIdFromQuery, serviceIdFromQuery, form, barbers, mergedServices]);

  const servicesForSelectedOperator = useMemo(() => {
    if (!selectedOperatorId || isLoadingBarbers || isLoadingServices) return [];
    const operator = barbers.find(b => b.id === selectedOperatorId);
    const canonicalIds = ['serv1', 'serv2', 'serv3', 'serv4'];
    const operatorServiceIds = (operator && Array.isArray(operator.services) && operator.services.length > 0)
      ? operator.services
      : canonicalIds;
    // Ensure the dropdown shows the 4 canonical services for all barbers
    const idsToUse = canonicalIds;
    return mergedServices.filter(s => idsToUse.includes(s.id));
  }, [selectedOperatorId, barbers, mergedServices, isLoadingBarbers, isLoadingServices]);

  useEffect(() => {
    if (selectedOperatorId) {
     const currentServiceId = form.getValues("serviceId");
     if (currentServiceId && !servicesForSelectedOperator.find(s => s.id === currentServiceId)) {
        form.setValue("serviceId", "");
     }
    }
  }, [selectedOperatorId, form, servicesForSelectedOperator]);

  const { data: availableSlots, isLoading: isLoadingBookings } = useQuery({
    queryKey: ['availableSlots', selectedOperatorId, selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '', selectedServiceId],
    queryFn: async () => {
      if (!selectedDate || !selectedOperatorId) return [];

      const operator = barbers.find(b => b.id === selectedOperatorId);
      if (!operator) return [];

      // Check for full-day unavailability first
      const isDayUnavailable = operator.unavailability?.some(period => {
        const start = startOfDay(parseISO(period.start));
        const end = startOfDay(parseISO(period.end));
        return isWithinInterval(selectedDate, { start, end }) && !period.startTime && !period.endTime;
      });

      if (isDayUnavailable) return [];

      // Generate slots based on operator's actual working hours
      let potentialSlots: AppointmentSlot[] = [];
      const dayOfWeek = getDay(selectedDate);
      const interval = 30; // 30 minute intervals

      // Get day name for working hours lookup
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
      const dayName = dayNames[dayOfWeek] as keyof typeof operator.workingHours;
      
      const workingHours = operator?.workingHours?.[dayName];
      
      if (workingHours && typeof workingHours === 'object' && 'start' in workingHours && 'end' in workingHours) {
        if (workingHours.breakStart && workingHours.breakEnd) {
          // Split schedule with break (morning + afternoon)
          // Mattina: da start a breakStart (es. 7:00-11:00)
          potentialSlots.push(...generateTimeSlots(workingHours.start, workingHours.breakStart, interval, selectedDate));
          // Pomeriggio: da breakEnd a 19:00 (orario fisso pomeridiano)
          potentialSlots.push(...generateTimeSlots(workingHours.breakEnd, "19:00", interval, selectedDate));
        } else {
          // Continuous schedule (Francesco)
          potentialSlots.push(...generateTimeSlots(workingHours.start, workingHours.end, interval, selectedDate));
        }
      }
      
      if (potentialSlots.length === 0) return [];

      // Fetch occupied slots using Cloud Function (secure and compliant with Firestore Rules)
      const occupiedSlotsData = await getOccupiedSlots({
        operatorId: selectedOperatorId,
        date: format(selectedDate, 'yyyy-MM-dd'),
        userId: currentUser?.uid, // Optional: to identify own appointments
      });
      const operatorBookedTimes = occupiedSlotsData.occupiedSlots.map(slot => slot.time);

      const now = new Date();
      const isToday = isEqual(startOfDay(selectedDate), startOfDay(now));
      
      // ⚠️ NUOVO: Ottieni durata servizio selezionato
      const selectedService = mergedServices.find(s => s.id === selectedServiceId);
      const serviceDuration = selectedService?.duration || 30;
      
      console.log('🔍 Servizio selezionato:', selectedService?.name, 'Durata:', serviceDuration, 'minuti');
      console.log('📅 Slot occupati:', operatorBookedTimes);

      // Filter and map potential slots to check availability
      return potentialSlots.map(slot => {
        const [slotHour, slotMinute] = slot.time.split(':').map(Number);
        const slotDateTime = setMinutes(setHours(new Date(selectedDate), slotHour), slotMinute);
        
        const isPast = isToday && isBefore(slotDateTime, now);

        let isTimeUnavailable = false;
        if (operator.unavailability) {
          isTimeUnavailable = operator.unavailability.some(period => {
            const start = startOfDay(parseISO(period.start));
            const end = startOfDay(parseISO(period.end));
            
            if (isWithinInterval(selectedDate, { start, end }) && period.startTime && period.endTime) {
              const unavailableStart = setMinutes(setHours(new Date(selectedDate), parseInt(period.startTime.split(':')[0])), parseInt(period.startTime.split(':')[1]));
              const unavailableEnd = setMinutes(setHours(new Date(selectedDate), parseInt(period.endTime.split(':')[0])), parseInt(period.endTime.split(':')[1]));
              return (isEqual(slotDateTime, unavailableStart) || isAfter(slotDateTime, unavailableStart)) && isBefore(slotDateTime, unavailableEnd);
            }
            return false;
          });
        }
        
        // ⚠️ NUOVO: Verifica che TUTTI gli slot consecutivi necessari siano liberi
        const slotsNeeded = getSlotsNeededForService(slot.time, serviceDuration);
        const allSlotsAvailable = !slotsNeeded.some(neededSlot => operatorBookedTimes.includes(neededSlot));
        
        if (serviceDuration > 30 && !allSlotsAvailable) {
          console.log(`⚠️ Slot ${slot.time} NON disponibile - Richiede:`, slotsNeeded, 'Occupati:', slotsNeeded.filter(s => operatorBookedTimes.includes(s)));
        }
        
        return {
            ...slot,
            isAvailable: allSlotsAvailable && !isPast && !isTimeUnavailable
        };
      });
    },
    enabled: !!selectedDate && !!selectedOperatorId && !!selectedServiceId && !isLoadingBarbers,
  });
  
 const addBookingMutation = useMutation({
    mutationFn: addBooking,
    onSuccess: async (bookingId, variables) => {
      queryClient.invalidateQueries({ queryKey: ['availableSlots'] });
      setBookingConfirmed(true);
      
      // ✅ Salva consensi in users_consents
      try {
        await saveUserConsent({
          userName: variables.userName,
          userEmail: variables.userEmail,
          userPhone: variables.userPhone || '',
          marketingConsent: (variables as any).marketingConsent || false,
          profilingConsent: (variables as any).profilingConsent || false,
          privacyPolicyAccepted: (variables as any).consentAccepted || true,
          termsAccepted: (variables as any).consentAccepted || true,
          bookingId: bookingId,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          source: 'web',
        });
        console.log('✅ Consensi salvati in users_consents per booking:', bookingId);
      } catch (consentError) {
        console.error('❌ Errore salvataggio consensi:', consentError);
        // Non bloccare la prenotazione se il salvataggio consensi fallisce
      }
      
      // Get full details for the email
      const barber = barbers.find(b => b.id === variables.operatorId);
      const service = mergedServices.find(s => s.id === variables.serviceId);

      // Send confirmation email via API (server-side)
      try {
        const appointmentDateObj = typeof variables.appointmentDate === 'string' 
          ? parseISO(variables.appointmentDate) 
          : variables.appointmentDate;
        
        await fetch('/api/book/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: variables.userName,
            customerEmail: variables.userEmail,
            bookingDate: format(appointmentDateObj, 'PPP', { locale: it }),
            bookingTime: variables.appointmentTime,
            barberName: barber?.name || 'N/A',
            serviceName: service?.name || 'N/A',
          }),
        });
      } catch (e) {
        console.error('Email API error', e);
        toast({
          title: "Errore Invio Email",
          description: `Si è verificato un errore durante l'invio dell'email di conferma.`,
          variant: "destructive",
        });
      }
      
       toast({
        title: "Prenotazione Confermata!",
        description: `Grazie, ${variables.userName}! Il tuo appuntamento è stato fissato. Riceverai un'email di conferma.`,
        variant: "default",
        className: "bg-success text-success-foreground",
      });
    },
    onError: (error) => {
      toast({
        title: "Errore Prenotazione",
        description: `Si è verificato un errore: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  async function onSubmit(data: BookingFormValues) {
    addBookingMutation.mutate({
      appointmentDate: format(data.date, "yyyy-MM-dd"),
      appointmentTime: data.time,
      operatorId: data.operatorId,
      serviceId: data.serviceId,
      userName: data.customerName,
      userEmail: data.customerEmail,
      userPhone: data.customerPhone,
      source: 'web',
      // Passa i consensi per salvarli dopo
      marketingConsent: data.marketingConsent,
      profilingConsent: data.profilingConsent,
      consentAccepted: data.consentAccepted,
    } as any);
  }

  const getSelectPlaceholder = () => {
    if (!selectedOperatorId) {
      if (selectedServiceId) {
        const service = mergedServices.find(s => s.id === selectedServiceId);
        return service ? service.name : "Prima seleziona un barbiere";
      }
      return "Prima seleziona un barbiere";
    }
    return "Seleziona un servizio";
  };


  if (bookingConfirmed) {
    return (
      <div className="text-center py-10">
        <CheckCircle2 className="mx-auto h-16 w-16 text-success mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Prenotazione Effettuata!</h2>
        <p className="text-muted-foreground mb-6">
          Riceverai a breve una conferma via email ({form.getValues("customerEmail")}). Non vediamo l'ora di vederti!
        </p>
        <Button onClick={() => {
          setBookingConfirmed(false);
          form.reset({
             operatorId: "",
             serviceId: "",
             customerName: "",
             customerPhone: "",
             customerEmail: "",
             time: "",
             consentAccepted: false,
             marketingConsent: false,
             profilingConsent: false,
             date: undefined
          });
        }}>
          Prenota un altro appuntamento
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="operatorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Barbiere</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleziona un barbiere" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {isLoadingBarbers ? <SelectItem value="loading" disabled>Caricamento...</SelectItem> : barbers.map((barber) => (
                      <SelectItem key={barber.id} value={barber.id}>
                        {barber.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="serviceId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Servizio</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} disabled={!selectedOperatorId}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={getSelectPlaceholder()} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                     {isLoadingServices ? <SelectItem value="loading" disabled>Caricamento...</SelectItem> : servicesForSelectedOperator.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col items-center">
              <FormLabel className="self-start">Data</FormLabel>
              <FormControl>
                 <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={(date) => {
                      field.onChange(date);
                      form.setValue("time", "");
                    }}
                    disabled={(date) => {
                        const day = getDay(date);
                        // Disable past dates, Sundays (0), and Mondays (1)
                        if (isBefore(date, startOfDay(new Date())) || day === 0 || day === 1) {
                            return true;
                        }
                        if (!selectedOperatorId) return false;
                        
                        const operator = barbers.find(b => b.id === selectedOperatorId);
                        if (!operator?.unavailability) return false;

                        // Check for full-day unavailability
                        return operator.unavailability.some(period => {
                            const start = startOfDay(parseISO(period.start));
                            const end = startOfDay(parseISO(period.end));
                            return isWithinInterval(date, { start, end }) && !period.startTime && !period.endTime;
                        });
                    }}
                    initialFocus
                    className="rounded-md border"
                    locale={it}
                  />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {selectedDate && selectedOperatorId && (
          <FormField
            control={form.control}
            name="time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Orario</FormLabel>
                {isLoadingBookings ? (
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Caricamento orari...</span>
                  </div>
                ) : (availableSlots && availableSlots.length > 0) ? (
                  <div
                    className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2"
                  >
                    {availableSlots.map((slot) => {
                      const isAvailable = slot.isAvailable;
                      return (
                        <div key={slot.time} className="flex flex-col gap-1">
                          <Button
                            type="button"
                            variant={field.value === slot.time ? "default" : "outline"}
                            onClick={() => field.onChange(slot.time)}
                            disabled={!isAvailable}
                            className={`w-full ${!isAvailable ? "text-muted-foreground line-through" : ""}`}
                          >
                            {slot.time}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nessun orario disponibile per la data o il barbiere selezionato. Il negozio potrebbe essere chiuso, l'operatore non disponibile, o tutti gli slot prenotati.</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="customerName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nome e Cognome</FormLabel>
                <FormControl>
                  <Input placeholder="Mario Rossi" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customerPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Numero di Telefono</FormLabel>
                <FormControl>
                  <Input placeholder="+39 333 1234567" {...field} />
                </FormControl>
                <FormDescription>
                  Ti contatteremo su questo numero per conferme.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="customerEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="mario.rossi@esempio.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="space-y-4 rounded-lg border p-4 bg-muted/30">
          <h3 className="font-semibold text-lg mb-2">Termini e condizioni</h3>
          <p className="text-sm text-muted-foreground mb-4">Acconsento all'utilizzo dei miei dati per:</p>
          
          <FormField
            control={form.control}
            name="marketingConsent"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="marketingConsent"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel htmlFor="marketingConsent" className="font-normal cursor-pointer">
                    Consenso marketing e comunicazioni. <Link href="/privacy" target="_blank" className="text-primary hover:underline">Dettaglio</Link>
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="profilingConsent"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="profilingConsent"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel htmlFor="profilingConsent" className="font-normal cursor-pointer">
                    Consenso profilazione. <Link href="/privacy" target="_blank" className="text-primary hover:underline">Dettaglio</Link>
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="consentAccepted"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 pt-2 border-t">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="consentAccepted"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel htmlFor="consentAccepted" className="font-semibold cursor-pointer">
                    Privacy e trattamento dati *. <Link href="/privacy" target="_blank" className="text-primary hover:underline">Dettaglio</Link>
                  </FormLabel>
                  <FormDescription className="text-xs">
                    Accetto la <Link href="/privacy" target="_blank" className="underline hover:text-primary">Privacy Policy</Link> e i <Link href="/terms" target="_blank" className="underline hover:text-primary">T&amp;C</Link>.
                  </FormDescription>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                form.setValue('marketingConsent', true, { shouldValidate: true });
                form.setValue('profilingConsent', true, { shouldValidate: true });
                form.setValue('consentAccepted', true, { shouldValidate: true });
              }}
            >
              Autorizzo tutti i trattamenti
            </Button>
          </div>
        </div>

        <Button type="submit" className="w-full md:w-auto text-lg py-6" disabled={addBookingMutation.isPending || !form.formState.isValid}>
          {addBookingMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Conferma in corso...
            </>
          ) : (
            "Conferma Prenotazione"
          )}
        </Button>
      </form>
    </Form>
  );
}

// Wrapping with Suspense for searchParams hook
export default function BookingForm() {
    return (
        <Suspense fallback={<div>Caricamento...</div>}>
            <BookingFormComponent />
        </Suspense>
    )
}

    

    