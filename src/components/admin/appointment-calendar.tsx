"use client";

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getBookingsForDateRange } from '@/lib/firebaseService';
import type { Barber } from '@/types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay } from 'date-fns';
import { it } from 'date-fns/locale';

interface AppointmentCalendarProps {
  barbers: Barber[];
  onDateClick?: (date: Date, operatorId: string) => void;
}

interface DayAppointments {
  [day: number]: number;
}

export default function AppointmentCalendar({ barbers, onDateClick }: AppointmentCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<DayAppointments>({});
  const [selectedOperator, setSelectedOperator] = useState<string>('tutti');
  const [loading, setLoading] = useState(false);

  // Mesi in italiano
  const months = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 
                  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  
  const daysOfWeek = ['LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB', 'DOM'];

  // Funzione per ottenere il colore in base al numero di prenotazioni
  const getColorByAppointments = (count: number) => {
    if (count === 0) return 'bg-muted';
    if (count <= 3) return 'bg-green-500';
    if (count <= 6) return 'bg-yellow-500';
    if (count <= 9) return 'bg-orange-500';
    return 'bg-red-500';
  };

  // Carica appuntamenti dal database
  const loadAppointments = async (year: number, month: number, operator: string) => {
    setLoading(true);
    
    try {
      const firstDay = startOfMonth(new Date(year, month));
      const lastDay = endOfMonth(new Date(year, month));
      
      const bookings = await getBookingsForDateRange(firstDay, lastDay);
      
      // Filtra per operatore se selezionato
      const filteredBookings = operator === 'tutti' 
        ? bookings 
        : bookings.filter(b => b.operatorId === operator);
      
      // Conta appuntamenti per giorno (solo confirmed e pending, escludendo placeholder)
      const appointmentsByDay: DayAppointments = {};
      
      filteredBookings.forEach(booking => {
        // Escludi placeholder "Slot Occupato" e conta solo confirmed/pending
        const isPlaceholder = booking.userId === 'SYSTEM_BLOCKED_SLOT' || 
                             (booking as any).isPlaceholder === true ||
                             booking.userName === 'Slot Occupato';
        
        if (!isPlaceholder && (booking.status === 'confirmed' || booking.status === 'pending')) {
          const bookingDate = new Date(booking.appointmentDate);
          const day = bookingDate.getDate();
          appointmentsByDay[day] = (appointmentsByDay[day] || 0) + 1;
        }
      });
      
      setAppointments(appointmentsByDay);
    } catch (error) {
      console.error('Error loading appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments(
      currentDate.getFullYear(), 
      currentDate.getMonth(),
      selectedOperator
    );
  }, [currentDate, selectedOperator]);

  // Ottieni i giorni del mese
  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

    const days: (number | null)[] = [];
    
    // Giorni vuoti all'inizio
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Giorni del mese
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };

  const changeMonth = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const days = getDaysInMonth();

  return (
    <div className="space-y-6">
      {/* Filtro Operatore */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtra per Barbiere</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={selectedOperator === 'tutti' ? 'default' : 'outline'}
              onClick={() => setSelectedOperator('tutti')}
            >
              Tutti
            </Button>
            {barbers.map(barber => (
              <Button
                key={barber.id}
                variant={selectedOperator === barber.id ? 'default' : 'outline'}
                onClick={() => setSelectedOperator(barber.id)}
              >
                {barber.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Calendario */}
      <Card>
        {/* Header Calendario */}
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost"
              size="icon"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            
            <CardTitle className="text-2xl">
              {months[currentDate.getMonth()]} {currentDate.getFullYear()}
            </CardTitle>
            
            <Button 
              variant="ghost"
              size="icon"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4">
          {/* Giorni della settimana */}
          <div className="grid grid-cols-7 mb-2">
            {daysOfWeek.map(day => (
              <div key={day} className="p-1 sm:p-2 text-center font-semibold text-xs sm:text-sm text-muted-foreground">
                {day}
              </div>
            ))}
          </div>

          {/* Griglia giorni */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              if (day === null) {
                return <div key={`empty-${index}`} className="aspect-square" />;
              }

              const appointmentCount = appointments[day] || 0;
              const colorClass = getColorByAppointments(appointmentCount);
              const today = new Date();
              const isToday = day === today.getDate() && 
                             currentDate.getMonth() === today.getMonth() &&
                             currentDate.getFullYear() === today.getFullYear();

              return (
                <div
                  key={day}
                  className={`aspect-square bg-card border rounded-lg p-1 sm:p-2 relative cursor-pointer hover:ring-2 hover:ring-primary transition group ${
                    isToday ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => {
                    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                    onDateClick?.(clickedDate, selectedOperator);
                  }}
                >
                  <div className="font-semibold text-sm sm:text-base mb-1">{day}</div>
                  
                  {/* Indicatore colorato */}
                  {appointmentCount > 0 && (
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-6 h-6 sm:w-7 sm:h-7 ${colorClass} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
                        {appointmentCount}
                      </div>
                      <span className="text-xs text-muted-foreground hidden sm:inline">
                        {appointmentCount === 1 ? 'app.' : 'app.'}
                      </span>
                    </div>
                  )}

                  {appointmentCount === 0 && (
                    <div className="text-center text-muted-foreground text-xs mt-2 hidden sm:block">Libero</div>
                  )}

                  {/* Tooltip al hover */}
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block bg-popover text-popover-foreground px-3 py-2 rounded-lg text-sm whitespace-nowrap z-10 shadow-xl border">
                    <div className="font-semibold">{day} {months[currentDate.getMonth()]}</div>
                    <div className="text-primary">{appointmentCount} prenotazioni</div>
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-popover"></div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="mt-6 pt-4 border-t">
            <h3 className="font-semibold mb-3 text-sm">Legenda:</h3>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-muted rounded border flex-shrink-0"></div>
                <span className="text-xs sm:text-sm">Nessuna</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-green-500 rounded flex-shrink-0"></div>
                <span className="text-xs sm:text-sm">1-3</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-yellow-500 rounded flex-shrink-0"></div>
                <span className="text-xs sm:text-sm">4-6</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-orange-500 rounded flex-shrink-0"></div>
                <span className="text-xs sm:text-sm">7-9</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-red-500 rounded flex-shrink-0"></div>
                <span className="text-xs sm:text-sm">10+</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading overlay */}
      {loading && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <Card className="p-6">
            <div className="text-lg">Caricamento appuntamenti...</div>
          </Card>
        </div>
      )}
    </div>
  );
}
