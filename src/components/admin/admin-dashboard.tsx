

"use client";

import type { Appointment, Barber, Service, BarberDelay, CustomerHistory, SortOrder, User, SlotNotification } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Loader2, LogOut, Users, CalendarDays, Search, Pencil, Trash2, PlusCircle, UserCog, RefreshCw, MoreHorizontal, Check, Globe, Smartphone, ArrowUpDown, History, CalendarIcon, X, Clock, Database, AlertTriangle, Bell, Archive, Users2, Calendar as CalendarViewIcon, Award, Coins } from 'lucide-react';
import { format, parseISO, isSameDay, addDays, parse as parseTime, addMinutes, getDay } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState, useMemo, Suspense, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { useDebounce } from '@/hooks/use-debounce';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAllAppointments, updateAppointment, deleteAppointment, completeWebBooking, getBarberDelaysForToday, setBarberDelay, getBarbers, getServices, addBooking, getRegisteredUsers, getActiveSlotNotifications, completePastAndOverdueAppointments, getBookingsForDateRange } from '@/lib/firebaseService';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { AppointmentFormValues } from './appointment-form-modal';
import { lazyWithRetry } from '@/components/utils/lazy-with-retry';
import Image from 'next/image';


const AppointmentFormModal = lazyWithRetry(() => import('./appointment-form-modal'));
const DelayManagerModal = lazyWithRetry(() => import('./delay-manager-modal'));
const AppointmentCalendar = lazyWithRetry(() => import('./appointment-calendar'));
import { RecurringConflictsDialog, type ConflictingBooking } from './recurring-conflicts-dialog';

interface AdminDashboardProps {
  onLogout: () => void;
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [mainTab, setMainTab] = useState('appointments'); // 'appointments', 'calendar', or 'history'
  const [appointmentStatusTab, setAppointmentStatusTab] = useState('upcoming'); // 'upcoming' or 'completed'
  const [barberFilter, setBarberFilter] = useState('all'); // 'all', 'op1', 'op2', etc.
  const [dateFilter, setDateFilter] = useState<Date | null>(null);
  const [historyBarberFilter, setHistoryBarberFilter] = useState<string | null>(null);
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [isAppointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [isDelayModalOpen, setDelayModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [managingDelayForBarber, setManagingDelayForBarber] = useState<Barber | null>(null);
  
  // Stati per dialog conflitti ricorrenze
  const [isConflictsDialogOpen, setConflictsDialogOpen] = useState(false);
  const [recurringConflicts, setRecurringConflicts] = useState<ConflictingBooking[]>([]);
  const [pendingRecurringData, setPendingRecurringData] = useState<AppointmentFormValues | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('appointmentDate');
  const { toast } = useToast();
  const [isProcessingPastAppointments, setIsProcessingPastAppointments] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hiddenCustomers, setHiddenCustomers] = useState<Set<string>>(new Set());

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    const processPastAndOverdue = async () => {
      setIsProcessingPastAppointments(true);
      try {
        const updatedCount = await completePastAndOverdueAppointments();
        if (updatedCount > 0) {
          toast({
            title: 'Aggiornamento Automatico',
            description: `${updatedCount} appuntamenti scaduti sono stati impostati come "completato".`
          });
          queryClient.invalidateQueries({ queryKey: ['appointments'] });
        }
      } catch (error) {
        console.error("Error auto-completing past/overdue appointments:", error);
        toast({
          title: "Errore Aggiornamento Automatico",
          description: "Impossibile completare gli appuntamenti scaduti.",
          variant: "destructive"
        });
      } finally {
        setIsProcessingPastAppointments(false);
      }
    };

    // Run immediately on mount and then every 60s
    processPastAndOverdue();
    intervalId = setInterval(processPastAndOverdue, 60_000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const { data: appointments = [], isLoading, isFetching, refetch: refetchAppointments } = useQuery<Appointment[]>({
    queryKey: ['appointments'],
    queryFn: getAllAppointments,
  });

  const { data: barbers = [], isLoading: isLoadingBarbers } = useQuery<Barber[]>({
    queryKey: ['barbers'],
    queryFn: getBarbers,
  });

  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: getServices,
  });
  
  const { data: barberDelays = [], refetch: refetchDelays } = useQuery<BarberDelay[]>({
    queryKey: ['barberDelaysForToday'],
    queryFn: getBarberDelaysForToday,
  });

  const { data: registeredUsers = [], isLoading: isLoadingUsers } = useQuery<User[]>({
    queryKey: ['registeredUsers'],
    queryFn: getRegisteredUsers,
  });

   const { data: slotNotifications = [], isLoading: isLoadingSlotNotifications } = useQuery<SlotNotification[]>({
    queryKey: ['slotNotifications'],
    queryFn: getActiveSlotNotifications,
  });


  const getBarberName = (barberId: string) => barbers.find(b => b.id === barberId)?.name || barberId;
  const getServiceName = (serviceId: string) => services.find(s => s.id === serviceId)?.name || serviceId;

  const addOrUpdateMutation = useMutation({
    mutationFn: async (appointmentData: { id?: string; data: AppointmentFormValues; skipConflictCheck?: boolean }) => {
        const { id, data, skipConflictCheck } = appointmentData;
        const finalDataBase = {
          operatorId: data.operatorId,
          serviceId: data.serviceId,
          userName: data.customerName,
          userEmail: data.customerEmail,
          userPhone: data.customerPhone,
          userId: data.userId,
          source: data.source,
        } as const;

        if (id) {
            await updateAppointment(id, {
                ...data,
                date: format(data.date, "yyyy-MM-dd"),
            });
        } else {
            // Gestione prenotazione singola o ricorrente
            console.log('🔍 Dati ricorrenza:', {
              isRecurring: data.isRecurring,
              recurrenceEndDate: data.recurrenceEndDate,
              recurrenceTime: data.recurrenceTime,
              recurrenceWeekday: data.recurrenceWeekday,
              recurrenceStartDate: data.recurrenceStartDate,
              date: data.date,
              recurrenceTimeType: typeof data.recurrenceTime,
              recurrenceTimeLength: data.recurrenceTime?.length
            });
            
            if (data.isRecurring && data.recurrenceEndDate && data.recurrenceTime && data.recurrenceTime.length > 0 && data.recurrenceWeekday !== undefined) {
              const startDate = data.recurrenceStartDate || data.date;
              const endDate = data.recurrenceEndDate;
              const weekday = data.recurrenceWeekday; // 0=Dom .. 6=Sab
              const timeStr = data.recurrenceTime && data.recurrenceTime.length > 0 ? data.recurrenceTime : data.time;
              const operatorId = data.operatorId;
              const serviceId = data.serviceId;

              console.log('📅 Ricorrenza - Start:', startDate, 'End:', endDate, 'Weekday:', weekday);
              console.log('👤 Dati cliente:', {
                userName: data.customerName,
                userEmail: data.customerEmail,
                userPhone: data.customerPhone,
                userId: data.userId
              });

              // allinea la prima data al weekday richiesto
              const startDow = getDay(startDate);
              const delta = (weekday - startDow + 7) % 7;
              let current = addDays(startDate, delta);
              
              console.log('📅 Prima occorrenza allineata:', current, 'Delta:', delta);
              console.log('📅 Confronto date - current:', current, 'endDate:', endDate, 'current <= endDate:', current <= endDate);

              // Preleva durata servizio per calcolo sovrapposizioni
              const servicesList = await getServices();
              const targetService = servicesList.find(s => s.id === serviceId);
              const serviceDuration = targetService?.duration ?? 30;

              // ⚠️ NUOVO: Se non skipConflictCheck, prima raccogliamo TUTTI i conflitti
              if (!skipConflictCheck && !data.recurrenceOverride) {
                const allConflicts: ConflictingBooking[] = [];
                let tempCurrent = current;
                
                while (tempCurrent <= endDate) {
                  const aptDate = format(tempCurrent, 'yyyy-MM-dd');
                  const startDT = parseISO(`${aptDate}T${timeStr}`);
                  const endDT = addMinutes(startDT, serviceDuration);

                  const dayBookings = await getBookingsForDateRange(tempCurrent, tempCurrent);
                  const conflicts = dayBookings.filter(b => 
                    b.operatorId === operatorId && 
                    (b.status === 'confirmed' || b.status === 'pending')
                  );
                  
                  conflicts.forEach(b => {
                    const bStart = parseISO(`${b.appointmentDate}T${b.appointmentTime}`);
                    const bService = servicesList.find(s => s.id === b.serviceId);
                    const bEnd = addMinutes(bStart, bService?.duration ?? 30);
                    const hasOverlap = (startDT >= bStart && startDT < bEnd) || 
                                      (endDT > bStart && endDT <= bEnd) || 
                                      (startDT <= bStart && endDT >= bEnd);
                    
                    if (hasOverlap && !allConflicts.find(c => c.id === b.id)) {
                      allConflicts.push({
                        id: b.id,
                        customerName: b.userName,
                        customerEmail: b.userEmail,
                        customerPhone: b.userPhone || '',
                        date: b.appointmentDate, // Alias per compatibilità
                        time: b.appointmentTime, // Alias per compatibilità
                        appointmentDate: b.appointmentDate,
                        appointmentTime: b.appointmentTime,
                        operatorId: b.operatorId,
                        serviceId: b.serviceId,
                        status: b.status,
                        conflictDate: tempCurrent,
                      } as ConflictingBooking);
                    }
                  });
                  
                  tempCurrent = addDays(tempCurrent, 7);
                }

                // Se ci sono conflitti, mostra il dialog invece di procedere
                if (allConflicts.length > 0) {
                  console.log('⚠️ Trovati', allConflicts.length, 'conflitti - Apertura dialog...');
                  setRecurringConflicts(allConflicts);
                  setPendingRecurringData(data);
                  setConflictsDialogOpen(true);
                  console.log('Dialog aperto:', true);
                  throw new Error('CONFLICTS_FOUND'); // Interrompe il flusso
                }
              }

              // Procedi con la creazione (solo se skipConflictCheck o nessun conflitto)
              let success = 0;
              let skipped = 0;
              let failed = 0;

              while (current <= endDate) {
                try {
                  const aptDate = format(current, 'yyyy-MM-dd');
                  const startDT = parseISO(`${aptDate}T${timeStr}`);
                  const endDT = addMinutes(startDT, serviceDuration);

                  console.log('📅 Tentativo creazione appuntamento:', aptDate, timeStr);

                  let canBook = true;
                  if (!data.recurrenceOverride) {
                    // Carica prenotazioni del giorno e verifica conflitti per l'operatore
                    const dayBookings = await getBookingsForDateRange(current, current);
                    const conflicts = dayBookings.filter(b => b.operatorId === operatorId && (b.status === 'confirmed' || b.status === 'pending'));
                    const hasOverlap = conflicts.some(b => {
                      const bStart = parseISO(`${b.appointmentDate}T${b.appointmentTime}`);
                      const bService = servicesList.find(s => s.id === b.serviceId);
                      const bEnd = addMinutes(bStart, bService?.duration ?? 30);
                      return (startDT >= bStart && startDT < bEnd) || (endDT > bStart && endDT <= bEnd) || (startDT <= bStart && endDT >= bEnd);
                    });
                    if (hasOverlap) {
                      canBook = false;
                      console.log('⚠️ Slot occupato, saltato:', aptDate);
                    }
                  }

                  if (canBook) {
                    const bookingData = {
                      ...finalDataBase,
                      appointmentDate: aptDate,
                      appointmentTime: timeStr,
                    };
                    console.log('📝 Dati inviati a addBooking:', bookingData);
                    await addBooking(bookingData as any);
                    success++;
                    console.log('✅ Appuntamento creato:', aptDate);
                  } else {
                    skipped++;
                  }
                } catch (e) {
                  failed++;
                  console.error('❌ Errore creazione:', e);
                }
                current = addDays(current, 7);
                console.log('📅 Prossima data:', current, 'End date:', endDate, 'Continua ciclo:', current <= endDate);
              }
              
              console.log('📊 Riepilogo - Creati:', success, 'Saltati:', skipped, 'Errori:', failed);

              if (failed === 0 && skipped === 0) {
                return; // success toast handled in onSuccess
              }
              return { _recurringSummary: { success, skipped, failed } } as any;
            } else {
              await addBooking({
                ...finalDataBase,
                appointmentDate: format(data.date, 'yyyy-MM-dd'),
                appointmentTime: data.time,
              } as any);
            }
        }
    },
    onSuccess: (result, variables) => {
        queryClient.invalidateQueries({ queryKey: ['appointments'] });
        const summary = (result as any)?._recurringSummary;
        if (summary) {
          const { success, skipped, failed } = summary;
          toast({ title: 'Ricorrenze create', description: `Creati: ${success}. Saltati: ${skipped}. Errori: ${failed}.` });
        } else {
          toast({ title: 'Successo', description: `Appuntamento ${variables.id ? 'aggiornato' : 'creato'}.` });
        }
        setAppointmentModalOpen(false);
        setEditingAppointment(null);
    },
    onError: (error, variables) => {
        // Non mostrare toast se sono stati trovati conflitti (il dialog si occupa di tutto)
        if (error.message === 'CONFLICTS_FOUND') {
          return;
        }
        toast({ title: 'Errore', description: `Impossibile ${variables.id ? 'aggiornare' : 'creare'} l'appuntamento: ${error.message}`, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['slotNotifications'] }); // Also refetch notifications
      toast({ title: 'Successo', description: 'Appuntamento eliminato.' });
    },
    onError: (error) => {
      toast({ title: 'Errore', description: `Impossibile eliminare l'appuntamento: ${error.message}`, variant: 'destructive' });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => deleteAppointment(id)));
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['slotNotifications'] });
      toast({ title: 'Eliminati', description: `${Array.isArray(vars) ? vars.length : 0} appuntamenti eliminati.` });
      setSelectedIds(new Set());
      setSelectionMode(false);
    },
    onError: (error) => {
      toast({ title: 'Errore', description: `Impossibile eliminare in blocco: ${error.message}`, variant: 'destructive' });
    },
  });

  // Loyalty feature removed: always complete booking without assigning points

  const completeWebBookingMutation = useMutation({
      mutationFn: (bookingId: string) => completeWebBooking(bookingId),
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['appointments'] });
          toast({ title: 'Successo', description: 'Servizio completato.' });
      },
      onError: (error) => {
          toast({ title: 'Errore', description: `Impossibile completare il servizio: ${error.message}`, variant: 'destructive' });
      }
  });
  
  // Mutation per salvare Ritardo/Anticipo operatore
  const setDelayMutation = useMutation({
    mutationFn: ({ barberId, delayMinutes }: { barberId: string; delayMinutes: number }) =>
      setBarberDelay(barberId, delayMinutes),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['barberDelaysForToday'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['slotNotifications'] });
      const dm = variables.delayMinutes;
      const label = dm > 0 ? `Ritardo di ${dm} min` : dm < 0 ? `Anticipo di ${Math.abs(dm)} min` : 'Aggiornamento orario';
      toast({ title: 'Salvato', description: `${label} impostato e utenti notificati.` });
      setManagingDelayForBarber(null);
      setDelayModalOpen(false);
    },
    onError: (error, variables) => {
      const dm = variables.delayMinutes;
      const label = dm > 0 ? 'ritardo' : dm < 0 ? 'anticipo' : 'aggiornamento';
      toast({ title: 'Errore', description: `Impossibile salvare ${label}: ${error.message}`, variant: 'destructive' });
    }
  });

  // Build filtered list (fix missing wrapper)
  const filteredAppointments = useMemo(() => {
    let filtered = [...appointments];

    if (barberFilter !== 'all') {
      filtered = filtered.filter(apt => apt.operatorId === barberFilter);
    }
    
    if (appointmentStatusTab === 'upcoming') {
        filtered = filtered.filter(apt => apt.status !== 'completed');
    } else {
        filtered = filtered.filter(apt => apt.status === 'completed');
    }

    if (dateFilter) {
      filtered = filtered.filter(apt => isSameDay(parseISO(apt.date), dateFilter));
    }
    
    if (debouncedSearchTerm) {
      return filtered.filter(apt =>
        apt.customerName.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        (apt.customerEmail && apt.customerEmail.toLowerCase().includes(debouncedSearchTerm.toLowerCase())) ||
        getBarberName(apt.operatorId).toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        getServiceName(apt.serviceId).toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        format(parseISO(apt.date), 'dd/MM/yyyy', { locale: it }).includes(debouncedSearchTerm)
      );
    }

    return filtered;
  }, [appointments, debouncedSearchTerm, barberFilter, appointmentStatusTab, dateFilter, services, barbers]);

  const sortedAppointments = useMemo(() => {
    return [...filteredAppointments].sort((a, b) => {
      const dateTimeA = parseISO(`${a.date}T${a.time}`);
      const dateTimeB = parseISO(`${b.date}T${b.time}`);
      if (sortOrder === 'appointmentDate') {
        // For upcoming, sort ascending (soonest first). For completed, sort descending (newest first).
        return appointmentStatusTab === 'upcoming' 
            ? dateTimeA.getTime() - dateTimeB.getTime() 
            : dateTimeB.getTime() - dateTimeA.getTime();
      } else { // sortOrder === 'registrationDate'
        const dateA = a.createdAt ? a.createdAt.getTime() : 0;
        const dateB = b.createdAt ? b.createdAt.getTime() : 0;
        return dateA - dateB; // Sort ascending by creation date
      }
    });
  }, [filteredAppointments, sortOrder, appointmentStatusTab]);

  const allSelectedCurrent = useMemo(() => {
    return sortedAppointments.length > 0 && sortedAppointments.every(a => selectedIds.has(a.id));
  }, [sortedAppointments, selectedIds]);

  const customerHistory = useMemo((): CustomerHistory[] => {
    if (!historyBarberFilter) return [];
    
    const relevantAppointments = appointments.filter(apt => apt.operatorId === historyBarberFilter);
    const customerMap = new Map<string, CustomerHistory>();

    relevantAppointments.forEach(apt => {
        const customerKey = apt.customerEmail?.toLowerCase() || apt.customerName.toLowerCase();
        if (!customerMap.has(customerKey)) {
            customerMap.set(customerKey, {
                name: apt.customerName,
                email: apt.customerEmail || 'N/A',
                phone: apt.customerPhone || 'N/A',
                bookingCount: 0
            });
        }
        const customerData = customerMap.get(customerKey)!;
        customerData.bookingCount += 1;
    });

    // Filter out hidden customers
    const allCustomers = Array.from(customerMap.values()).sort((a, b) => b.bookingCount - a.bookingCount);
    return allCustomers.filter(customer => {
      const customerKey = customer.email?.toLowerCase() || customer.name.toLowerCase();
      return !hiddenCustomers.has(`${historyBarberFilter}:${customerKey}`);
    });

  }, [appointments, historyBarberFilter, hiddenCustomers]);


  const handleSaveSubmit = async (data: AppointmentFormValues) => {
    if (editingAppointment) {
      await addOrUpdateMutation.mutateAsync({ id: editingAppointment.id, data });
    } else {
      await addOrUpdateMutation.mutateAsync({ data });
      // If admin is creating a NEW appointment for a NEW account (no userId)
      // and an email is provided, send confirmation email like the public booking.
      try {
        if (!data.userId && data.customerEmail) {
          const barber = barbers.find(b => b.id === data.operatorId);
          const service = services.find(s => s.id === data.serviceId);
          await fetch('/api/book/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customerName: data.customerName,
              customerEmail: data.customerEmail,
              bookingDate: format(data.date, 'PPP', { locale: it }),
              bookingTime: data.time,
              barberName: barber?.name || 'N/A',
              serviceName: service?.name || 'N/A',
            }),
          });
        }
      } catch (e) {
        console.error('Email API error (admin add)', e);
        // Non bloccare il flusso, ma possiamo mostrare un toast se presente
      }
    }
  };

  // Handler per il dialog dei conflitti ricorrenti
  const handleDeleteConflict = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    // Rimuovi il conflitto dalla lista
    setRecurringConflicts(prev => prev.filter(c => c.id !== id));
  };

  const handleEditConflict = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setAppointmentModalOpen(true);
    // NON chiudere il dialog dei conflitti - l'utente vuole rimanere lì
    // setConflictsDialogOpen(false);
  };

  const handleProceedWithRecurring = async () => {
    if (!pendingRecurringData) return;
    
    try {
      // Procedi con la creazione saltando il check dei conflitti
      await addOrUpdateMutation.mutateAsync({ 
        data: pendingRecurringData, 
        skipConflictCheck: true 
      });
      
      // Pulisci lo stato
      setPendingRecurringData(null);
      setRecurringConflicts([]);
      setConflictsDialogOpen(false);
      setAppointmentModalOpen(false);
    } catch (error) {
      console.error('Errore creazione ricorrenze:', error);
    }
  };

  const handleCancelRecurring = () => {
    setPendingRecurringData(null);
    setRecurringConflicts([]);
    setConflictsDialogOpen(false);
  };
  
  const handleOpenAppointmentModal = (appointment: Appointment | null) => {
    setEditingAppointment(appointment);
    setAppointmentModalOpen(true);
  }

  const handleOpenDelayModal = (barber: Barber) => {
    setManagingDelayForBarber(barber);
    setDelayModalOpen(true);
  }

  const handleSaveDelay = (delayMinutes: number) => {
    if (managingDelayForBarber) {
      setDelayMutation.mutate({ barberId: managingDelayForBarber.id, delayMinutes });
    }
  };

  const handleCalendarDateClick = (date: Date, operatorId: string) => {
    // Cambia al tab appuntamenti
    setMainTab('appointments');
    // Imposta il filtro data
    setDateFilter(date);
    // Imposta il filtro operatore (se non è "tutti", altrimenti lascia "all")
    setBarberFilter(operatorId === 'tutti' ? 'all' : operatorId);
    // Scroll verso l'alto per vedere gli appuntamenti
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteService = (apt: Appointment) => {
    completeWebBookingMutation.mutate(apt.id);
  };

  const toggleSelectionMode = () => {
    setSelectionMode((prev) => {
      if (prev) setSelectedIds(new Set());
      return !prev;
    });
  };

  const toggleSelect = (id: string, checked?: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const isChecked = checked ?? !prev.has(id);
      if (isChecked) next.add(id); else next.delete(id);
      return next;
    });
  };

  const toggleSelectAllCurrent = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(sortedAppointments.map(a => a.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const getStatusBadgeVariant = (status: Appointment['status']) => {
    switch(status) {
        case 'confirmed': return 'default';
        case 'pending': return 'secondary';
        case 'completed': return 'success';
        case 'cancelled': return 'destructive';
        default: return 'outline';
    }
  }

  const refetchAll = () => {
    refetchAppointments();
    refetchDelays();
  }

  const loadingFallback = <div>Caricamento modulo...</div>;

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-3xl font-bold tracking-tight">Pannello di Amministrazione</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <Button variant="default" onClick={() => handleOpenAppointmentModal(null)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Aggiungi Appuntamento
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/operators">
                  <UserCog className="mr-2 h-4 w-4" />
                  Gestisci Operatori
                </Link>
              </Button>
               <Button variant="outline" asChild>
                <Link href="/admin/users">
                  <Users2 className="mr-2 h-4 w-4" />
                  Gestisci Utenti
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/loyalty">
                  <Coins className="mr-2 h-4 w-4" />
                  Gestione FBCoins
                </Link>
              </Button>
              <Button variant="default" asChild>
                <Link href="/admin/loyalty-qr">
                  <Award className="mr-2 h-4 w-4" />
                  Schermo QR
                </Link>
              </Button>
              
              <Button variant="outline" onClick={onLogout} className="sm:ml-auto">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </CardContent>
        </Card>
        
        <Tabs value={mainTab} onValueChange={setMainTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="appointments"><CalendarDays className="mr-2 h-4 w-4" />Appuntamenti</TabsTrigger>
              <TabsTrigger value="calendar"><CalendarViewIcon className="mr-2 h-4 w-4" />Calendario</TabsTrigger>
              <TabsTrigger value="history"><History className="mr-2 h-4 w-4" />Cronologia Clienti</TabsTrigger>
          </TabsList>

          <TabsContent value="appointments" className="mt-4">
              <Card className="shadow-lg">
                  <CardHeader>
                      <CardTitle>Gestione Appuntamenti</CardTitle>
                      <CardDescription>Visualizza e gestisci tutti gli appuntamenti. Filtra per data, operatore o stato.</CardDescription>
                  </CardHeader>
                  <CardContent>
                      <div className="flex flex-col gap-4">
                          {/* Filters Row */}
                          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-x-6 gap-y-4 p-2 border rounded-lg bg-muted/50">
                              {/* Barber Filter */}
                              <div className="flex flex-col items-center sm:items-start gap-2 w-full sm:w-auto">
                                  <p className="text-sm font-medium text-center sm:text-left">Operatore:</p>
                                  <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-start">
                                      {/* Row: Tutti */}
                                      <div className="w-full sm:w-auto flex justify-center sm:justify-start">
                                        <div className="flex items-center gap-2 w-full max-w-[280px] sm:w-auto sm:max-w-none">
                                          <Button
                                            size="sm"
                                            className="flex-1 justify-center text-center text-sm sm:text-base font-semibold px-4 py-2"
                                            variant={barberFilter === 'all' ? 'default' : 'outline'}
                                            onClick={() => setBarberFilter('all')}
                                          >
                                            Tutti
                                          </Button>
                                        </div>
                                      </div>
                                      {/* Rows: Each barber */}
                                      {isLoadingBarbers ? <p className="text-xs">Caricamento...</p> : barbers.map(barber => {
                                          const delay = barberDelays?.find(d => d.barberId === barber.id)?.delayMinutes || 0;
                                          return (
                                            <div key={barber.id} className="w-full sm:w-auto flex justify-center sm:justify-start">
                                              <div className="flex items-center gap-2 w-full max-w-[280px] sm:w-auto sm:max-w-none">
                                                <Button
                                                  size="sm"
                                                  className="flex-1 justify-center text-center text-base sm:text-lg font-semibold px-6 py-3"
                                                  variant={barberFilter === barber.id ? 'default' : 'outline'}
                                                  onClick={() => setBarberFilter(barber.id)}
                                                >
                                                  {barber.name}
                                                  {delay > 0 && (
                                                    <span className="ml-2 text-xs opacity-80 hidden sm:inline-flex items-center gap-1">
                                                      <Clock className="h-3 w-3" /> {delay} min
                                                    </span>
                                                  )}
                                                </Button>
                                                <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => handleOpenDelayModal(barber)}>
                                                  <Clock className="h-4 w-4" />
                                                </Button>
                                              </div>
                                            </div>
                                          );
                                      })}
                                  </div>
                              </div>
                              {/* Status Filter */}
                              <div className="flex flex-col items-start gap-2">
                                  <p className="text-sm font-medium">Stato:</p>
                                  <Tabs value={appointmentStatusTab} onValueChange={setAppointmentStatusTab}>
                                      <TabsList>
                                          <TabsTrigger value="upcoming">In Arrivo</TabsTrigger>
                                          <TabsTrigger value="completed">Completati</TabsTrigger>
                                      </TabsList>
                                  </Tabs>
                              </div>
                          </div>

                          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-x-6 gap-y-4 p-2 border rounded-lg bg-muted/50">
                              {/* Date Filter */}
                              <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-medium">Data:</p>
                                  <Button variant={!dateFilter ? "secondary" : "outline"} size="sm" onClick={() => setDateFilter(null)}>Tutti</Button>
                                  <Button variant={dateFilter && isSameDay(dateFilter, new Date()) ? "secondary" : "outline"} size="sm" onClick={() => setDateFilter(new Date())}>Oggi</Button>
                                  <Button variant={dateFilter && isSameDay(dateFilter, addDays(new Date(), 1)) ? "secondary" : "outline"} size="sm" onClick={() => setDateFilter(addDays(new Date(), 1))}>Domani</Button>
                                  <Popover>
                                      <PopoverTrigger asChild>
                                          <Button id="date" variant={"outline"} size="sm" className={cn("basis-full w-full sm:basis-auto sm:w-[180px] justify-start text-left font-normal", !dateFilter && "text-muted-foreground")}>
                                              <CalendarIcon className="mr-2 h-4 w-4" />
                                              {dateFilter ? format(dateFilter, 'dd/MM/yy') : <span>Scegli data</span>}
                                          </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-auto p-0" align="start">
                                          <Calendar initialFocus mode="single" selected={dateFilter || undefined} onSelect={(date) => setDateFilter(date || null)} locale={it}/>
                                      </PopoverContent>
                                  </Popover>
                                  {dateFilter && (
                                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDateFilter(null)}>
                                          <X className="h-4 w-4" />
                                      </Button>
                                  )}
                              </div>
                              
                              {/* Search Filter */}
                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                  <div className="relative flex-1 sm:flex-initial">
                                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                      <Input
                                          type="text"
                                          placeholder="Cerca per nome, email, servizio..."
                                          value={searchTerm}
                                          onChange={(e) => setSearchTerm(e.target.value)}
                                          className="pl-9 w-full sm:w-[280px]"
                                      />
                                  </div>
                                  {searchTerm && (
                                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSearchTerm('')}>
                                          <X className="h-4 w-4" />
                                      </Button>
                                  )}
                              </div>
                              
                              <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                                  <Button variant="outline" onClick={() => setSortOrder(prev => prev === 'appointmentDate' ? 'registrationDate' : 'appointmentDate')}>
                                      <ArrowUpDown className="mr-2 h-4 w-4" />
                                      Ordina per: {sortOrder === 'appointmentDate' ? 'Data Appuntamento' : 'Data Registrazione'}
                                  </Button>
                                  <Button variant="ghost" size="icon" onClick={refetchAll} disabled={isFetching}>
                                      <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                                  </Button>
                                  <Button variant={selectionMode ? 'secondary' : 'outline'} onClick={toggleSelectionMode}>
                                      {selectionMode ? 'Annulla Selezione' : 'Seleziona'}
                                  </Button>
                                  {selectionMode && (
                                      <AlertDialog>
                                          <AlertDialogTrigger asChild>
                                              <Button variant="destructive" disabled={selectedIds.size === 0 || bulkDeleteMutation.isPending}>
                                                  <Trash2 className="mr-2 h-4 w-4" /> Elimina selezionati ({selectedIds.size})
                                              </Button>
                                          </AlertDialogTrigger>
                                          <AlertDialogContent>
                                              <AlertDialogHeader>
                                                  <AlertDialogTitle>Confermi l'eliminazione?</AlertDialogTitle>
                                                  <AlertDialogDescription>Questa azione eliminerà definitivamente {selectedIds.size} appuntamenti.</AlertDialogDescription>
                                              </AlertDialogHeader>
                                              <AlertDialogFooter>
                                                  <AlertDialogCancel>Annulla</AlertDialogCancel>
                                                  <AlertDialogAction onClick={() => bulkDeleteMutation.mutate(Array.from(selectedIds))} className="bg-destructive hover:bg-destructive/90">Elimina</AlertDialogAction>
                                              </AlertDialogFooter>
                                          </AlertDialogContent>
                                      </AlertDialog>
                                  )}
                              </div>
                          </div>

                          {/* Appointments List/Table */}
                          {(isLoading || isLoadingBarbers || isLoadingServices || isProcessingPastAppointments) ? <p>Caricamento appuntamenti...</p> : sortedAppointments.length > 0 ? (
                            <>
                              {/* Desktop table */}
                              <div className="hidden md:block overflow-x-auto border rounded-lg">
                                  <Table>
                                      <TableHeader>
                                          <TableRow>
                                              {selectionMode && (
                                                  <TableHead className="w-10">
                                                      <Checkbox checked={allSelectedCurrent} onCheckedChange={(v) => toggleSelectAllCurrent(!!v)} aria-label="Seleziona tutti" />
                                                  </TableHead>
                                              )}
                                              <TableHead>Cliente</TableHead>
                                              <TableHead>Data e Ora</TableHead>
                                              <TableHead>Operatore</TableHead>
                                              <TableHead>Servizio</TableHead>
                                              <TableHead>Stato</TableHead>
                                              <TableHead>Creato il</TableHead>
                                              <TableHead className="text-right">Azioni</TableHead>
                                          </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                          {sortedAppointments.map((apt) => {
                                              const appointmentDate = parseISO(apt.date);
                                              const isTodayApt = isSameDay(appointmentDate, new Date());
                                              const delay = isTodayApt ? barberDelays.find(d => d.barberId === apt.operatorId)?.delayMinutes || 0 : 0;
                                              
                                              let adjustedTime: string | null = null;
                                              if (delay !== 0) {
                                                const originalTime = parseTime(apt.time, 'HH:mm', appointmentDate);
                                                adjustedTime = format(addMinutes(originalTime, delay), 'HH:mm');
                                              }

                                              const slotNotification = slotNotifications.find(
                                                sn => sn.notificationDate === format(parseISO(apt.date), 'yyyy-MM-dd') && 
                                                      sn.notificationTime === apt.time && 
                                                      sn.operatorId === apt.operatorId
                                              );

                                              return (
                                                  <TableRow key={apt.id}>
                                                      {selectionMode && (
                                                        <TableCell className="w-10">
                                                          <Checkbox checked={selectedIds.has(apt.id)} onCheckedChange={(v) => toggleSelect(apt.id, !!v)} aria-label="Seleziona appuntamento" />
                                                        </TableCell>
                                                      )}
                                                      <TableCell className="font-medium">
                                                          <div>{apt.customerName}</div>
                                                          <div className="text-xs text-muted-foreground">{apt.customerEmail}</div>
                                                          {apt.customerPhone && (
                                                            <div className="text-xs text-muted-foreground">{apt.customerPhone}</div>
                                                          )}
                                                          {apt.source === 'web' || apt.source === 'web-admin' ? (
                                                              <Badge variant="outline" className="mt-1 flex items-center w-fit">
                                                                  <Globe className="mr-1 h-3 w-3" /> Utente Web
                                                              </Badge>
                                                          ) : apt.source === 'app' ? (
                                                              <Badge variant="outline" className="mt-1 flex items-center w-fit">
                                                                  <Smartphone className="mr-1 h-3 w-3" /> Utente App
                                                              </Badge>
                                                          ) : null}
                                                      </TableCell>
                                                      <TableCell>
                                                          <div className="font-semibold flex items-center gap-2">
                                                              {format(appointmentDate, 'dd/MM/yyyy', { locale: it })}
                                                              {slotNotification && (
                                                                  <Tooltip>
                                                                    <TooltipTrigger>
                                                                        <Bell className="h-4 w-4 text-primary" />
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <p>Notifica richiesta da: {slotNotification.userEmail}</p>
                                                                    </TooltipContent>
                                                                  </Tooltip>
                                                              )}
                                                          </div>
                                                          <div className="flex items-center text-sm">
                                                          {adjustedTime ? (
                                                              <div className="flex items-center gap-2">
                                                                <span className="line-through text-muted-foreground">{apt.time}</span>
                                                                <span className={cn("font-semibold", delay > 0 ? "text-destructive" : "text-green-600")}>{adjustedTime}</span>
                                                              </div>
                                                          ) : (
                                                              <span className="text-muted-foreground">{apt.time}</span>
                                                          )}
                                                          </div>
                                                          {delay > 0 && (
                                                              <p className="text-xs text-destructive flex items-center mt-1">
                                                                  <AlertTriangle className="mr-1 h-3 w-3" />
                                                                  Ritardo di {delay} min
                                                              </p>
                                                          )}
                                                          {delay < 0 && (
                                                              <p className="text-xs text-green-600 flex items-center mt-1">
                                                                  Anticipo di {Math.abs(delay)} min
                                                              </p>
                                                          )}
                                                      </TableCell>
                                                      <TableCell>{getBarberName(apt.operatorId)}</TableCell>
                                                      <TableCell>{getServiceName(apt.serviceId)}</TableCell>
                                                      <TableCell>
                                                          <Badge variant={getStatusBadgeVariant(apt.status)}>
                                                              {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
                                                          </Badge>
                                                      </TableCell>
                                                      <TableCell>
                                                          {apt.createdAt ? format(apt.createdAt, 'dd/MM/yy HH:mm', { locale: it }) : 'N/A'}
                                                      </TableCell>
                                                      <TableCell className="text-right">
                                                          <DropdownMenu>
                                                              <DropdownMenuTrigger asChild>
                                                                  <Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Apri menu</span><MoreHorizontal className="h-4 w-4" /></Button>
                                                              </DropdownMenuTrigger>
                                                              <DropdownMenuContent align="end">
                                                                  <DropdownMenuLabel>Azioni</DropdownMenuLabel>
                                                                  {apt.status !== 'completed' && (
                                                                      <DropdownMenuItem onClick={() => handleCompleteService(apt)} disabled={completeWebBookingMutation.isPending}>
                                                                          <Check className="mr-2 h-4 w-4" />
                                                                          <span>Completa Servizio</span>
                                                                      </DropdownMenuItem>
                                                                  )}
                                                                  <DropdownMenuItem onClick={() => handleOpenAppointmentModal(apt)}><Pencil className="mr-2 h-4 w-4" /><span>Modifica</span></DropdownMenuItem>
                                                                  <DropdownMenuSeparator />
                                                                  <AlertDialog>
                                                                      <AlertDialogTrigger asChild>
                                                                          <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /><span>Elimina</span></div>
                                                                      </AlertDialogTrigger>
                                                                      <AlertDialogContent>
                                                                          <AlertDialogHeader><AlertDialogTitle>Sei sicuro?</AlertDialogTitle><AlertDialogDescription>Questa azione non può essere annullata. L'appuntamento verrà eliminato.</AlertDialogDescription></AlertDialogHeader>
                                                                          <AlertDialogFooter><AlertDialogCancel>Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate(apt.id)} className="bg-destructive hover:bg-destructive/90">Elimina</AlertDialogAction></AlertDialogFooter>
                                                                      </AlertDialogContent>
                                                                  </AlertDialog>
                                                              </DropdownMenuContent>
                                                          </DropdownMenu>
                                                      </TableCell>
                                                  </TableRow>
                                              );
                                          })}
                                      </TableBody>
                                  </Table>
                              </div>

                              {/* Mobile list */}
                              <div className="md:hidden flex flex-col gap-3">
                                {sortedAppointments.map((apt) => {
                                  const appointmentDate = parseISO(apt.date);
                                  const isTodayApt = isSameDay(appointmentDate, new Date());
                                  const delay = isTodayApt ? barberDelays.find(d => d.barberId === apt.operatorId)?.delayMinutes || 0 : 0;
                                  let adjustedTime: string | null = null;
                                  if (delay !== 0) {
                                    const originalTime = parseTime(apt.time, 'HH:mm', appointmentDate);
                                    adjustedTime = format(addMinutes(originalTime, delay), 'HH:mm');
                                  }
                                  return (
                                    <Card key={apt.id} className="overflow-hidden">
                                      <CardContent className="p-4 space-y-2">
                                        <div className="flex items-start justify-between gap-3">
                                          <div>
                                            <div className="font-semibold">{apt.customerName}</div>
                                            <div className="text-xs text-muted-foreground">{apt.customerEmail}</div>
                                            {apt.customerPhone && (
                                              <div className="text-xs text-muted-foreground">{apt.customerPhone}</div>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-2">
                                            {selectionMode && (
                                              <Checkbox
                                                checked={selectedIds.has(apt.id)}
                                                onCheckedChange={(v) => toggleSelect(apt.id, !!v)}
                                                aria-label="Seleziona appuntamento"
                                              />
                                            )}
                                            <Badge variant={getStatusBadgeVariant(apt.status)}>{apt.status}</Badge>
                                          </div>
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{format(appointmentDate, 'dd/MM/yyyy', { locale: it })}</div>
                                          <div className="flex items-center gap-2"><Clock className="h-4 w-4" />{adjustedTime ? (
                                            <span className="flex items-center gap-2"><span className="line-through text-muted-foreground">{apt.time}</span><span className={cn('font-semibold', delay > 0 ? 'text-destructive' : 'text-green-600')}>{adjustedTime}</span></span>
                                          ) : (
                                            <span>{apt.time}</span>
                                          )}</div>
                                          <div className="flex items-center gap-2"><Users className="h-4 w-4" />{getBarberName(apt.operatorId)}</div>
                                          <div className="flex items-center gap-2"><Archive className="h-4 w-4" />{getServiceName(apt.serviceId)}</div>
                                        </div>
                                        <div className="flex flex-wrap gap-2 pt-2">
                                          {apt.status !== 'completed' && (
                                            <Button size="sm" onClick={() => handleCompleteService(apt)} disabled={completeWebBookingMutation.isPending}>
                                              <Check className="mr-2 h-4 w-4" /> Completa
                                            </Button>
                                          )}
                                          <Button size="sm" variant="outline" onClick={() => handleOpenAppointmentModal(apt)}>
                                            <Pencil className="mr-2 h-4 w-4" /> Modifica
                                          </Button>
                                          <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                              <Button size="sm" variant="destructive">
                                                <Trash2 className="mr-2 h-4 w-4" /> Elimina
                                              </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                              <AlertDialogHeader>
                                                <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                                                <AlertDialogDescription>Questa azione non può essere annullata. L'appuntamento verrà eliminato.</AlertDialogDescription>
                                              </AlertDialogHeader>
                                              <AlertDialogFooter>
                                                <AlertDialogCancel>Annulla</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => deleteMutation.mutate(apt.id)} className="bg-destructive hover:bg-destructive/90">Elimina</AlertDialogAction>
                                              </AlertDialogFooter>
                                            </AlertDialogContent>
                                          </AlertDialog>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  );
                                })}
                              </div>
                            </>
                          ) : (
                              <p className="text-muted-foreground text-center py-4">Nessun appuntamento trovato per i filtri selezionati.</p>
                          )}
                      </div>
                  </CardContent>
              </Card>
          </TabsContent>
          
          <TabsContent value="calendar" className="mt-4">
              <Suspense fallback={
                <Card className="shadow-lg">
                  <CardContent className="p-8">
                    <div className="flex items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin" />
                      <span className="ml-2">Caricamento calendario...</span>
                    </div>
                  </CardContent>
                </Card>
              }>
                {barbers && <AppointmentCalendar barbers={barbers} onDateClick={handleCalendarDateClick} />}
              </Suspense>
          </TabsContent>
          
          <TabsContent value="history" className="mt-4">
              <Card className="shadow-lg">
                  <CardHeader>
                      <CardTitle>Cronologia Clienti per Operatore</CardTitle>
                      <CardDescription>Seleziona un operatore per vedere la lista di tutti i clienti che si sono prenotati con lui.</CardDescription>
                  </CardHeader>
                  <CardContent>
                      <Tabs value={historyBarberFilter || ""} onValueChange={(val) => setHistoryBarberFilter(val || null)}>
                          <TabsList className="flex flex-wrap justify-center gap-2">
                              {isLoadingBarbers ? <TabsTrigger value="loading" disabled>Caricamento...</TabsTrigger> : barbers.map(barber => (
                                  <TabsTrigger key={barber.id} value={barber.id} className="text-base sm:text-lg font-semibold px-4 py-2">
                                    <span className="w-full text-center block">{barber.name}</span>
                                  </TabsTrigger>
                              ))}
                          </TabsList>
                      </Tabs>
                      {isLoading ? <p>Caricamento dati...</p> : historyBarberFilter ? (
                          customerHistory.length > 0 ? (
                              <div className="overflow-x-auto mt-6 border rounded-lg">
                                  <Table>
                                      <TableHeader>
                                          <TableRow>
                                              <TableHead>Nome Cliente</TableHead>
                                              <TableHead>Email</TableHead>
                                              <TableHead>Telefono</TableHead>
                                              <TableHead>N. Prenotazioni</TableHead>
                                              <TableHead className="text-right">Azioni</TableHead>
                                          </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                          {customerHistory.map(customer => (
                                              <TableRow key={customer.email}>
                                                  <TableCell className="font-medium">{customer.name}</TableCell>
                                                  <TableCell>{customer.email}</TableCell>
                                                  <TableCell>{customer.phone}</TableCell>
                                                  <TableCell><Badge variant="secondary">{customer.bookingCount}</Badge></TableCell>
                                                  <TableCell className="text-right">
                                                      <Button 
                                                          size="sm" 
                                                          variant="ghost"
                                                          onClick={() => {
                                                              const customerKey = customer.email?.toLowerCase() || customer.name.toLowerCase();
                                                              setHiddenCustomers(prev => {
                                                                  const next = new Set(prev);
                                                                  next.add(`${historyBarberFilter}:${customerKey}`);
                                                                  return next;
                                                              });
                                                              toast({ 
                                                                  title: 'Cliente nascosto', 
                                                                  description: `${customer.name} è stato nascosto dalla cronologia di ${getBarberName(historyBarberFilter!)}.` 
                                                              });
                                                          }}
                                                      >
                                                          <X className="mr-2 h-4 w-4" /> Nascondi
                                                      </Button>
                                                  </TableCell>
                                              </TableRow>
                                          ))}
                                      </TableBody>
                                  </Table>
                              </div>
                          ) : (
                              <p className="text-muted-foreground text-center py-6">Nessun cliente trovato per {getBarberName(historyBarberFilter)}.</p>
                          )
                      ) : (
                          <p className="text-muted-foreground text-center py-6">Seleziona un operatore per visualizzare la cronologia.</p>
                      )}
                  </CardContent>
              </Card>
          </TabsContent>
        </Tabs>
        
        <Suspense fallback={loadingFallback}>
          {isAppointmentModalOpen && (
            <AppointmentFormModal
              isOpen={isAppointmentModalOpen}
              onOpenChange={setAppointmentModalOpen}
              onSave={handleSaveSubmit}
              appointment={editingAppointment}
              barbers={barbers}
              services={services}
              users={registeredUsers}
              mode={editingAppointment ? 'edit' : 'add'}
            />
          )}
        </Suspense>
        <Suspense fallback={loadingFallback}>
            {isDelayModalOpen && managingDelayForBarber && (
              <DelayManagerModal
                isOpen={isDelayModalOpen}
                onOpenChange={setDelayModalOpen}
                onSave={handleSaveDelay}
                barber={managingDelayForBarber}
                currentDelay={barberDelays?.find(d => d.barberId === managingDelayForBarber.id)?.delayMinutes || 0}
              />
            )}
        </Suspense>

        {/* Dialog conflitti ricorrenze */}
        <RecurringConflictsDialog
          isOpen={isConflictsDialogOpen}
          onOpenChange={setConflictsDialogOpen}
          conflicts={recurringConflicts}
          onDeleteConflict={handleDeleteConflict}
          onEditConflict={handleEditConflict}
          onProceedAnyway={handleProceedWithRecurring}
          onCancel={handleCancelRecurring}
        />
      </div>
    </TooltipProvider>
  );
}
