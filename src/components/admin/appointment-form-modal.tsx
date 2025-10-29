
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useEffect, useMemo, useState } from "react";
import { format, parseISO, isValid, getDay, startOfDay, isBefore, isEqual, addMinutes, isWithinInterval, isAfter, parse as parseTime } from 'date-fns';
import { it } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';


import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CalendarIcon, Loader2 } from "lucide-react";
import type { Appointment, Barber, Service, User, AppointmentSlot, WorkingHours } from '@/types';
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import { ScrollArea } from "../ui/scroll-area";
import { getBookingsForDateRange } from '@/lib/firebaseService';
import { Label } from "@/components/ui/label";
import { useIsMobile } from "@/hooks/use-mobile";


const appointmentFormSchema = z
  .object({
    customerName: z
      .string()
      .min(2, "Il nome deve contenere almeno 2 caratteri")
      .max(50, "Nome troppo lungo")
      .regex(
        /^[a-zA-ZàáâäãåąčćęèéêëėįìíîïłńòóôöõøùúûüųūÿýżźñçčšžÀÁÂÄÃÅĄĆČĖĘÈÉÊËĖĮÌÍÎÏŁŃÒÓÔÖÕØÙÚÛÜŲŪŸÝŻŹÑßÇŒÆČŠŽ∂ð ,.'-]+$/u,
        "Nome non valido. Usa solo lettere, spazi e ', . -"
      ),
    // Nessuna regex qui: la applichiamo condizionatamente in superRefine
    customerPhone: z.string().optional().or(z.literal('')),
    customerEmail: z.string().email("Email non valida").optional().or(z.literal('')),
    operatorId: z.string().min(1, "Seleziona un barbiere"),
    serviceId: z.string().min(1, "Seleziona un servizio"),
    date: z.date({ required_error: "Seleziona una data" }),
    // time è richiesto solo per prenotazione singola (non ricorrente)
    time: z.string().optional().or(z.literal('')),
    status: z.enum(['pending', 'confirmed', 'cancelled', 'completed'], { required_error: "Seleziona uno stato" }),
    source: z.enum(['web', 'app', 'web-admin']).optional(),
    consentAccepted: z.boolean().default(false).optional(),
    userId: z.string().optional(),
    // Ricorrenza
    isRecurring: z.boolean().optional().default(false),
    recurrenceWeekday: z.number().min(0).max(6).optional(), // 0=Dom ... 6=Sab
    recurrenceStartDate: z.date().optional(),
    recurrenceEndDate: z.date().optional(),
    // recurrenceTime è richiesto solo in modalità ricorrente
    recurrenceTime: z.string().optional().or(z.literal('')),
    recurrenceOverride: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    // Nessun controllo sul numero di telefono in pagina admin
    
    // Validazione condizionale tra time e recurrenceTime
    if (data.isRecurring) {
      if (!data.recurrenceTime || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(data.recurrenceTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recurrenceTime'],
          message: 'Inserisci un orario ricorrente valido (HH:MM)'
        });
      }
    } else {
      if (!data.time || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(data.time)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['time'],
          message: 'Seleziona un orario valido (HH:MM)'
        });
      }
    }
  });

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

interface AppointmentFormModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (data: AppointmentFormValues) => void;
  appointment?: Appointment | null;
  barbers: Barber[];
  services: Service[];
  users: User[];
  mode: 'add' | 'edit';
}

const generateTimeSlots = (workingHours: WorkingHours | undefined, intervalMinutes: number, date: Date): AppointmentSlot[] => {
    if (!workingHours || !date) return [];
    
    const slots: AppointmentSlot[] = [];
    const { start, end, breakStart, breakEnd } = workingHours;
  
    const createSlotsForPeriod = (startTimeStr: string, endTimeStr: string) => {
      let currentTime = parseTime(startTimeStr, 'HH:mm', date);
      const endTimeDate = parseTime(endTimeStr, 'HH:mm', date);
      
      while (isBefore(currentTime, endTimeDate)) {
          slots.push({ time: format(currentTime, 'HH:mm'), isAvailable: true });
          currentTime = addMinutes(currentTime, intervalMinutes);
      }
    };
  
    if (breakStart && breakEnd) {
      // Morning shift
      createSlotsForPeriod(start, breakStart);
      // Afternoon shift
      createSlotsForPeriod(breakEnd, end);
    } else {
      // Continuous shift
      createSlotsForPeriod(start, end);
    }
  
    return slots;
};

export default function AppointmentFormModal({
  isOpen,
  onOpenChange,
  onSave,
  appointment,
  barbers,
  services,
  users,
  mode,
}: AppointmentFormModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerType, setCustomerType] = useState<'new' | 'existing'>('new');
  const [userSearch, setUserSearch] = useState('');
  const debouncedUserSearch = useDebounce(userSearch, 300);
  const [isUserSelected, setIsUserSelected] = useState(false);
  const [isOverrideMode, setIsOverrideMode] = useState(false);


  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      operatorId: "",
      serviceId: "",
      time: "",
      status: "confirmed",
      source: "web-admin",
      consentAccepted: false,
      userId: "",
      isRecurring: false,
      recurrenceWeekday: undefined,
      recurrenceStartDate: undefined,
      recurrenceEndDate: undefined,
      recurrenceTime: "",
      recurrenceOverride: false,
    },
  });
  
  const selectedOperatorId = form.watch("operatorId");
  const selectedDate = form.watch("date");
  const selectedServiceId = form.watch("serviceId");
  const isRecurring = form.watch('isRecurring');
  const isMobile = useIsMobile();


  const resetAndPrefillForm = (apt: Appointment | null) => {
    if (apt) {
      const appointmentDate = parseISO(apt.date);
      let formSource: 'app' | 'web' | 'web-admin' | undefined;
      if (apt.source === 'app') {
        formSource = 'app';
      } else if (apt.source === 'web' || apt.source === 'web-admin') {
        formSource = 'web-admin';
      }

      form.reset({
        ...apt,
        customerName: apt.customerName ?? "",
        customerPhone: apt.customerPhone ?? "",
        customerEmail: apt.customerEmail ?? "",
        date: isValid(appointmentDate) ? appointmentDate : new Date(),
        userId: apt.userId,
        time: apt.time,
        source: formSource,
      });
      if (apt.userId) {
        setCustomerType('existing');
        setUserSearch(apt.customerName ?? '');
        setIsUserSelected(true);
      } else {
        setCustomerType('new');
        setIsUserSelected(false);
        setUserSearch('');
      }
    } else {
      form.reset({
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        operatorId: "",
        serviceId: "",
        date: undefined,
        time: "",
        status: "confirmed",
        source: 'web-admin',
        consentAccepted: false,
        userId: "",
      });
      setCustomerType('new');
      setIsUserSelected(false);
      setUserSearch('');
    }
  };


  useEffect(() => {
    if (isOpen) {
        resetAndPrefillForm(appointment || null);
        setIsOverrideMode(mode === 'edit'); // Start in override mode when editing
    }
  }, [appointment, mode, isOpen]);

  const servicesForSelectedOperator = useMemo(() => {
    if (!selectedOperatorId) return services;
    const operator = barbers.find(b => b.id === selectedOperatorId);
    if (!operator) return services;
    return services.filter(s => operator.services.includes(s.id));
  }, [selectedOperatorId, barbers, services]);

  useEffect(() => {
    if (selectedOperatorId) {
        const currentServiceId = form.getValues("serviceId");
        const operator = barbers.find(b => b.id === selectedOperatorId);
        if (operator && currentServiceId && !operator.services.includes(currentServiceId)) {
             form.setValue("serviceId", "");
        }
    }
  }, [selectedOperatorId, form, barbers]);

    const { data: availableSlots, isLoading: isLoadingBookings } = useQuery({
    queryKey: ['availableSlots', selectedOperatorId, selectedServiceId, selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''],
    queryFn: async () => {
      if (!selectedDate || !selectedOperatorId || !selectedServiceId) return [];

      const operator = barbers.find(b => b.id === selectedOperatorId);
      const service = services.find(s => s.id === selectedServiceId);
      if (!operator || !service) return [];
      
      // helper to remove accents
      const stripAccents = (s: string) =>
        s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      const dayIdx = getDay(selectedDate); // 0=Sun ... 6=Sat

      const enDays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
      const itDays = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
      const itDaysNoAccents = itDays.map(stripAccents); // domenica,lunedi,martedi,...

      const candidates = [
        enDays[dayIdx],
        itDays[dayIdx],
        itDaysNoAccents[dayIdx],
      ] as (keyof Barber['workingHours'])[];

      const workingHoursKey = candidates.find(k => operator?.workingHours && k in operator.workingHours);
      const workingHours = workingHoursKey ? operator!.workingHours![workingHoursKey] : undefined;

      if (!workingHours) return []; // Day is not a working day

      const isDayUnavailable = operator.unavailability?.some(period => {
        const start = startOfDay(parseISO(period.start));
        const end = startOfDay(parseISO(period.end));
        return isWithinInterval(selectedDate, { start, end }) && !period.startTime && !period.endTime;
      });

      if (isDayUnavailable) return [];
      
      const potentialSlots = generateTimeSlots(workingHours, 30, selectedDate);
      
      if (potentialSlots.length === 0) return [];

      const bookedSlots = await getBookingsForDateRange(selectedDate, selectedDate);
      const operatorBookedTimes = bookedSlots
        .filter(b => b.operatorId === selectedOperatorId && (b.status === 'confirmed' || b.status === 'pending') && b.id !== appointment?.id)
        .map(b => {
            const serviceBooked = services.find(s => s.id === b.serviceId);
            return {
                start: parseISO(`${b.appointmentDate}T${b.appointmentTime}`),
                end: addMinutes(parseISO(`${b.appointmentDate}T${b.appointmentTime}`), serviceBooked?.duration || 30)
            }
        });

      const now = new Date();
      const isToday = isEqual(startOfDay(selectedDate), startOfDay(now));

      return potentialSlots.map(slot => {
        const slotDateTime = parseISO(`${format(selectedDate, 'yyyy-MM-dd')}T${slot.time}`);
        const slotEndDateTime = addMinutes(slotDateTime, service.duration);

        const isBooked = operatorBookedTimes.some(booked => {
           return (isAfter(slotDateTime, booked.start) && isBefore(slotDateTime, booked.end)) ||
                   (isAfter(slotEndDateTime, booked.start) && isBefore(slotEndDateTime, booked.end)) ||
                   (isEqual(slotDateTime, booked.start)) ||
                   (isBefore(slotDateTime, booked.start) && isAfter(slotEndDateTime, booked.end));
        });

        const isPast = isToday && isBefore(slotDateTime, now);

        let isTimeUnavailable = false;
        if (operator.unavailability) {
          isTimeUnavailable = operator.unavailability.some(period => {
            const start = startOfDay(parseISO(period.start));
            const end = startOfDay(parseISO(period.end));
            
            if (isWithinInterval(selectedDate, { start, end }) && period.startTime && period.endTime) {
              const unavailableStart = parseISO(`${format(selectedDate, 'yyyy-MM-dd')}T${period.startTime}`);
              const unavailableEnd = parseISO(`${format(selectedDate, 'yyyy-MM-dd')}T${period.endTime}`);
              return (isAfter(slotDateTime, unavailableStart) || isEqual(slotDateTime, unavailableStart)) && isBefore(slotDateTime, unavailableEnd);
            }
            return false;
          });
        }
        
        return {
            ...slot,
            isAvailable: !isBooked && !isPast && !isTimeUnavailable
        };
      });
    },
    enabled: !!selectedDate && !!selectedOperatorId && !!selectedServiceId && !isOverrideMode && !isRecurring,
  });


  const filteredUsers = useMemo(() => {
    const list = !debouncedUserSearch
      ? users
      : users.filter(user =>
          (user.fullName && user.fullName.toLowerCase().includes(debouncedUserSearch.toLowerCase())) ||
          (user.email && user.email.toLowerCase().includes(debouncedUserSearch.toLowerCase()))
        );
    // ordina alfabeticamente per nome poi email
    return [...list].sort((a, b) =>
      (a.fullName || '').localeCompare(b.fullName || '') || (a.email || '').localeCompare(b.email || '')
    );
  }, [debouncedUserSearch, users]);

 const handleUserSelect = (user: User) => {
    form.setValue('userId', user.id);
    form.setValue('customerName', user.fullName ?? '');
    form.setValue('customerEmail', user.email ?? '');
    form.setValue('customerPhone', user.phoneNumber ?? '');
    // In modalità ADD, un utente esistente è sempre considerato "app".
    // In EDIT preserviamo la sorgente esistente dell'appuntamento.
    if (mode === 'add') {
      form.setValue('source', 'app');
    }
    setUserSearch(user.fullName ?? '');
    setIsUserSelected(true);
  };


  async function onSubmit(data: AppointmentFormValues) {
    console.log('📝 Form submit - Dati completi:', data);
    setIsSubmitting(true);
    try {
      await onSave(data);
    } catch (error) {
      console.error("Error in onSave callback:", error);
      toast({
        title: "Errore",
        description: "Si è verificato un errore durante il salvataggio.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? 'Aggiungi Nuovo Appuntamento' : 'Modifica Appuntamento'}</DialogTitle>
          <DialogDescription>
            {mode === 'add' ? 'Compila i dettagli per creare un nuovo appuntamento.' : 'Modifica i dettagli dell\'appuntamento.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-2">

            <FormField
              name="customerType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormControl>
                    <RadioGroup
                      onValueChange={(value: 'new' | 'existing') => {
                        setCustomerType(value);
                        if (value === 'new') {
                           form.setValue('userId', '');
                           form.setValue('customerName', '');
                           form.setValue('customerEmail', '');
                           form.setValue('customerPhone', '');
                           // Solo in creazione settiamo la sorgente di default a web-admin
                           if (mode === 'add') {
                             form.setValue('source', 'web-admin');
                           }
                           setUserSearch('');
                           setIsUserSelected(false);
                        }
                      }}
                      value={customerType}
                      className="flex space-x-4"
                    >
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="new" />
                        </FormControl>
                        <FormLabel className="font-normal">Account Nuovo</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="existing" />
                        </FormControl>
                        <FormLabel className="font-normal">Account Esistente</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Sezione Prenotazione Ricorrente */}
            <div className="mt-2 border-t pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-medium">Prenotazione ricorrente</Label>
                <Switch
                  checked={!!form.watch('isRecurring')}
                  onCheckedChange={(v) => {
                    form.setValue('isRecurring', v);
                    if (v) {
                      // Imposta valori predefiniti per la ricorrenza
                      if (!form.getValues('date')) {
                        form.setValue('date', new Date());
                      }
                      // Imposta il giorno della settimana di default basato sulla data corrente
                      if (form.getValues('recurrenceWeekday') === undefined) {
                        const currentDate = form.getValues('date') || new Date();
                        form.setValue('recurrenceWeekday', getDay(currentDate));
                      }
                    }
                  }}
                />
              </div>
              {form.watch('isRecurring') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="recurrenceWeekday"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Giorno della settimana</FormLabel>
                        <Select
                          onValueChange={(val) => form.setValue('recurrenceWeekday', Number(val))}
                          value={field.value !== undefined ? field.value.toString() : getDay(form.watch('date') || new Date()).toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleziona giorno" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'].map((d, idx) => (
                              <SelectItem key={idx} value={idx.toString()}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="recurrenceTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Orario ricorrente (HH:MM)</FormLabel>
                        <FormControl>
                          <Input placeholder="10:00" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="recurrenceStartDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Da</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            min="1900-01-01"
                            max="2100-12-31"
                            value={form.watch('recurrenceStartDate') ? format(form.watch('recurrenceStartDate') as Date, 'yyyy-MM-dd') : ''}
                            onChange={(e) => {
                              const dateValue = e.target.value;
                              if (dateValue) {
                                // Crea una data locale invece di UTC
                                const [year, month, day] = dateValue.split('-').map(Number);
                                form.setValue('recurrenceStartDate', new Date(year, month - 1, day));
                              } else {
                                form.setValue('recurrenceStartDate', undefined);
                              }
                            }}
                            className="w-full"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="recurrenceEndDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>A</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            value={form.watch('recurrenceEndDate') ? format(form.watch('recurrenceEndDate') as Date, 'yyyy-MM-dd') : ''}
                            onChange={(e) => {
                              const dateValue = e.target.value;
                              if (dateValue) {
                                // Crea una data locale invece di UTC
                                const [year, month, day] = dateValue.split('-').map(Number);
                                form.setValue('recurrenceEndDate', new Date(year, month - 1, day));
                              } else {
                                form.setValue('recurrenceEndDate', undefined);
                              }
                            }}
                            min={form.watch('recurrenceStartDate') ? format(form.watch('recurrenceStartDate') as Date, 'yyyy-MM-dd') : undefined}
                            max="2100-12-31"
                            className="w-full"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center space-x-2 pt-2">
                    <Switch
                      id="recurrence-override"
                      checked={!!form.watch('recurrenceOverride')}
                      onCheckedChange={(v) => form.setValue('recurrenceOverride', v)}
                    />
                    <Label htmlFor="recurrence-override">Forza tutti gli appuntamenti ricorrenti</Label>
                  </div>
                </div>
              )}
            </div>

            {customerType === 'existing' ? (
              <div className="relative">
                 <FormLabel>Cerca Cliente</FormLabel>
                 <Input
                   placeholder="Cerca oppure scorri l'elenco..."
                   value={userSearch}
                   onChange={(e) => {
                    setUserSearch(e.target.value);
                    setIsUserSelected(false);
                   }}
                 />
                 {filteredUsers.length > 0 && !isUserSelected && (
                    <ScrollArea className="absolute z-10 w-full bg-background border rounded-md shadow-lg mt-1 h-40">
                      <div className="p-2">
                      {filteredUsers.map(user => (
                        <div
                          key={user.id}
                          onClick={() => handleUserSelect(user)}
                          className="p-2 hover:bg-accent rounded-md cursor-pointer"
                        >
                          <p className="font-semibold">{user.fullName}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      ))}
                      </div>
                    </ScrollArea>
                 )}
              </div>
            ) : null}


            <FormField
              control={form.control}
              name="customerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome Cliente</FormLabel>
                  <FormControl>
                    <Input placeholder="Mario Rossi" {...field} value={field.value ?? ""} disabled={customerType === 'existing'} />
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
                  <FormLabel>Telefono Cliente</FormLabel>
                  <FormControl>
                    <Input placeholder="+393331234567" {...field} value={field.value ?? ""} disabled={customerType === 'existing'} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="customerEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Cliente (Opzionale)</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="mario.rossi@esempio.com" {...field} value={field.value ?? ""} disabled={customerType === 'existing'} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="operatorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Barbiere</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleziona un barbiere" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {barbers.map((barber) => (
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
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value} disabled={!selectedOperatorId}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={!selectedOperatorId ? "Prima seleziona un barbiere" : "Seleziona un servizio"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {servicesForSelectedOperator.map((service) => (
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
            
            {!isRecurring && (
              <div className="flex items-center space-x-2 pt-2">
                  <Switch
                      id="override-mode"
                      checked={isOverrideMode}
                      onCheckedChange={(checked) => {
                          setIsOverrideMode(checked);
                          if (!checked) { // when turning off, revalidate time
                             form.trigger("time");
                          }
                      }}
                  />
                  <Label htmlFor="override-mode">Forza Prenotazione (ignora controlli)</Label>
              </div>
            )}

            {!isRecurring && (
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data</FormLabel>
                    {isMobile ? (
                      <FormControl>
                        <Input
                          type="date"
                          value={field.value ? format(field.value, 'yyyy-MM-dd') : ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            const d = v ? parseISO(v) : undefined;
                            field.onChange(d);
                            form.setValue('time', '');
                          }}
                          placeholder="Seleziona una data"
                        />
                      </FormControl>
                    ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP", { locale: it })
                              ) : (
                                <span>Scegli una data</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={(date) => {
                              field.onChange(date);
                              form.setValue("time", ""); // Reset time on date change
                            }}
                            initialFocus
                            locale={it}
                            disabled={(date) => {
                              // In modalità FORZA, consenti qualsiasi data
                              if (isOverrideMode) return false;

                              const dayOfWeek = getDay(date);
                              const isPastDate = isBefore(date, startOfDay(new Date()));
                              // Also check against operator's working days if an operator is selected
                              if (selectedOperatorId) {
                                const operator = barbers.find(b => b.id === selectedOperatorId);
                                if (operator?.workingHours) {
                                   const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                                   const enDays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
                                   const itDaysNoAccents = ['domenica','lunedi','martedi','mercoledi','giovedi','venerdi','sabato'];
                                   const dayKey = enDays[dayOfWeek];
                                   const dayKeyIt = itDaysNoAccents[dayOfWeek];
                                   
                                   if (!operator.workingHours[dayKey] && !operator.workingHours[dayKeyIt]) {
                                       return true; // Disable if not a working day
                                   }
                                }
                              } else {
                                // Default to disabling Sunday and Monday if no operator is selected
                                 if (dayOfWeek === 0 || dayOfWeek === 1) return true;
                              }
                              return isPastDate;
                            }}
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {!isRecurring && isOverrideMode ? (
              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Orario (HH:MM)</FormLabel>
                    <FormControl>
                      <Input placeholder="10:30" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (!isRecurring && (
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
                      <ScrollArea className="h-48">
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 pr-4">
                          {availableSlots.map((slot) => (
                          <FormItem key={slot.time} className="flex items-center">
                              <FormControl>
                              <Button
                                  type="button"
                                  variant={field.value === slot.time ? "default" : "outline"}
                                  onClick={() => field.onChange(slot.time)}
                                  disabled={!slot.isAvailable}
                                  className={`w-full ${!slot.isAvailable ? "text-muted-foreground line-through" : ""}`}
                              >
                                  {slot.time}
                              </Button>
                              </FormControl>
                          </FormItem>
                          ))}
                      </div>
                      </ScrollArea>
                      ) : (
                       <p className="text-sm text-muted-foreground">Seleziona barbiere, servizio e data per vedere gli orari.</p>
                      )}
                  </FormItem>
                  )}
                />
            ))}

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stato</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleziona uno stato" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="confirmed">Confermato</SelectItem>
                      <SelectItem value="cancelled">Annullato</SelectItem>
                      <SelectItem value="completed">Completato</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">Annulla</Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'add' ? 'Aggiungi Appuntamento' : 'Salva Modifiche'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
