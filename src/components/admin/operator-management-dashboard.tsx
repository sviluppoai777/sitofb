
"use client";

import type { Barber, UnavailabilityPeriod } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, isValid, isBefore, startOfDay, parse as parseTime, compareAsc, isEqual } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState, useEffect } from 'react';
import { UserCog, PlusCircle, Trash2, CalendarIcon, ClockIcon, Pencil } from 'lucide-react';
import type { DateRange } from "react-day-picker";

interface OperatorManagementDashboardProps {
  operators: Barber[];
  onUpdateOperatorUnavailability: (operatorId: string, unavailabilityPeriod: UnavailabilityPeriod, action: 'add' | 'remove' | 'edit') => void;
}

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export default function OperatorManagementDashboard({ operators, onUpdateOperatorUnavailability }: OperatorManagementDashboardProps) {
  const { toast } = useToast();
  const [selectedOperatorId, setSelectedOperatorId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editingPeriod, setEditingPeriod] = useState<UnavailabilityPeriod | null>(null);

  const handleSaveUnavailability = () => {
    if (!selectedOperatorId || !dateRange || !dateRange.from ) { // dateRange.to can be same as from for single day
      toast({
        title: "Errore",
        description: "Seleziona un operatore e almeno una data di inizio valida.",
        variant: "destructive",
      });
      return;
    }
    
    const effectiveEndDate = dateRange.to || dateRange.from; // If to is not set, it's a single day

    if (isBefore(effectiveEndDate, dateRange.from)) {
      toast({
        title: "Errore Intervallo Date",
        description: "La data di fine non può essere precedente alla data di inizio.",
        variant: "destructive",
      });
      return;
    }

    if ((startTime && !timeRegex.test(startTime)) || (endTime && !timeRegex.test(endTime))) {
        toast({ title: "Errore", description: "Formato ora non valido (HH:MM).", variant: "destructive" });
        return;
    }

    if ((startTime && !endTime) || (!startTime && endTime)) {
         toast({ title: "Errore", description: "Devi fornire sia l'ora di inizio che quella di fine.", variant: "destructive" });
        return;
    }

    if (startTime && endTime) {
        const todayForTimeComparison = new Date(); // Use a fixed date for time comparison only
        const startDateWithTime = parseTime(startTime, 'HH:mm', todayForTimeComparison);
        const endDateWithTime = parseTime(endTime, 'HH:mm', todayForTimeComparison);
        if (compareAsc(endDateWithTime, startDateWithTime) <= 0) {
          toast({ title: "Errore", description: "L'ora di fine deve essere successiva all'ora di inizio.", variant: "destructive" });
          return;
        }
    }
    
    // Build the period object carefully, excluding optional fields if they are empty
    let periodData: Partial<UnavailabilityPeriod> & { start: string; end: string; id: string; } = {
        id: isEditMode && editingPeriod ? editingPeriod.id : Math.random().toString(36).substring(2, 11),
        start: format(dateRange.from, "yyyy-MM-dd"),
        end: format(effectiveEndDate, "yyyy-MM-dd"),
    };
    if (startTime) periodData.startTime = startTime;
    if (endTime) periodData.endTime = endTime;
    if (reason) periodData.reason = reason;

    if (isEditMode) {
      onUpdateOperatorUnavailability(selectedOperatorId, periodData, 'edit');
    } else {
      onUpdateOperatorUnavailability(selectedOperatorId, periodData, 'add');
    }

    resetForm();
  };

  const handleRemoveUnavailability = (operatorId: string, periodId: string) => {
    // For remove, we only need the ID of the period.
    // We can construct a minimal UnavailabilityPeriod object for the handler.
    onUpdateOperatorUnavailability(operatorId, { id: periodId, start: '', end: '' }, 'remove');
  };

  const openUnavailabilityForm = (operatorId: string, periodToEdit?: UnavailabilityPeriod) => {
    setSelectedOperatorId(operatorId);
    if (periodToEdit) {
      setIsEditMode(true);
      setEditingPeriod(periodToEdit);
      setDateRange({ from: parseISO(periodToEdit.start), to: parseISO(periodToEdit.end) });
      setStartTime(periodToEdit.startTime || "");
      setEndTime(periodToEdit.endTime || "");
      setReason(periodToEdit.reason || "");
    } else {
      setIsEditMode(false);
      setEditingPeriod(null);
      setDateRange(undefined);
      setStartTime("");
      setEndTime("");
      setReason("");
    }
    setIsFormOpen(true);
  };

  const resetForm = () => {
    setDateRange(undefined);
    setStartTime("");
    setEndTime("");
    setReason("");
    setIsFormOpen(false);
    setSelectedOperatorId(null);
    setIsEditMode(false);
    setEditingPeriod(null);
  }

  return (
    <div className="space-y-8">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl flex items-center">
            <UserCog className="mr-3 h-6 w-6 text-primary" />
            Gestione Indisponibilità Operatori
          </CardTitle>
          <CardDescription className="max-w-prose text-sm sm:text-base">
            Visualizza e imposta i periodi e le fasce orarie di assenza per ciascun operatore.
            Gli operatori non saranno prenotabili durante questi periodi/orari.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isFormOpen && selectedOperatorId && (
            <Card className="p-4 border-dashed">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">
                  {isEditMode ? 'Modifica Indisponibilità' : 'Aggiungi Indisponibilità'} per {operators.find(op => op.id === selectedOperatorId)?.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="date-range" className="text-sm sm:text-base">Periodo di Assenza (Giorni)</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date-range"
                        variant={"outline"}
                        className="w-full justify-start text-left font-normal mt-1"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange?.from ? (
                          (dateRange.to || dateRange.from) ? ( // Handle single day selection where to might be undefined initially
                            <>
                              {format(dateRange.from, "LLL dd, y", { locale: it })}
                              {dateRange.to && !isEqual(dateRange.from, dateRange.to) ? ` - ${format(dateRange.to, "LLL dd, y", { locale: it })}` : ""}
                            </>
                          ) : (
                            format(dateRange.from, "LLL dd, y", { locale: it })
                          )
                        ) : (
                          <span>Seleziona un intervallo di giorni</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={setDateRange}
                        numberOfMonths={2}
                        locale={it}
                        disabled={(date) => isBefore(date, startOfDay(new Date()))}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start-time" className="text-sm sm:text-base">Ora Inizio (Opzionale HH:MM)</Label>
                    <Input 
                      id="start-time" 
                      type="time"
                      value={startTime} 
                      onChange={(e) => setStartTime(e.target.value)} 
                      placeholder="Es. 09:00" 
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-time" className="text-sm sm:text-base">Ora Fine (Opzionale HH:MM)</Label>
                    <Input 
                      id="end-time" 
                      type="time"
                      value={endTime} 
                      onChange={(e) => setEndTime(e.target.value)} 
                      placeholder="Es. 13:00" 
                      className="mt-1"
                    />
                  </div>
                </div>
                 <p className="text-xs sm:text-sm text-muted-foreground">
                    Lasciare vuoti i campi ora per indicare l'intera giornata. Specificare entrambi se si vuole una fascia oraria.
                  </p>
                <div>
                  <Label htmlFor="reason" className="text-sm sm:text-base">Motivo (Opzionale)</Label>
                  <Input 
                    id="reason" 
                    value={reason} 
                    onChange={(e) => setReason(e.target.value)} 
                    placeholder="Es. Ferie, Malattia" 
                    className="mt-1"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                  <Button className="w-full sm:w-auto" variant="outline" onClick={resetForm}>Annulla</Button>
                  <Button className="w-full sm:w-auto" onClick={handleSaveUnavailability}>
                    {isEditMode ? <Pencil className="mr-2 h-4 w-4" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                    {isEditMode ? 'Salva Modifiche' : 'Aggiungi Periodo'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {operators.map((operator) => (
            <Card key={operator.id} className="overflow-hidden">
              <CardHeader className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-muted/50 p-4 gap-3">
                <CardTitle className="text-lg sm:text-xl">{operator.name}</CardTitle>
                {(!isFormOpen || selectedOperatorId !== operator.id || !isEditMode) && (
                  <Button size="sm" className="w-full sm:w-auto" onClick={() => openUnavailabilityForm(operator.id)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Imposta Assenza
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-4">
                {(!operator.unavailability || operator.unavailability.length === 0) && (
                  <p className="text-sm text-muted-foreground">Nessun periodo di indisponibilità impostato.</p>
                )}
                {operator.unavailability && operator.unavailability.length > 0 && (
                  <ul className="space-y-2">
                    {operator.unavailability.map((period) => (
                      <li key={period.id} className="flex justify-between items-center p-3 border rounded-md bg-accent/10">
                        <div>
                          <p className="font-medium flex items-center">
                            <CalendarIcon className="mr-2 h-4 w-4 text-primary/70" />
                            {isValid(parseISO(period.start)) ? format(parseISO(period.start), 'dd/MM/yyyy', { locale: it }) : 'Data inizio non valida'} - {isValid(parseISO(period.end)) ? format(parseISO(period.end), 'dd/MM/yyyy', { locale: it }) : 'Data fine non valida'}
                          </p>
                          {period.startTime && period.endTime && (
                            <p className="text-sm text-muted-foreground flex items-center mt-1">
                              <ClockIcon className="mr-2 h-4 w-4 text-primary/70" />
                              Dalle {period.startTime} alle {period.endTime}
                            </p>
                          )}
                          {period.reason && <p className="text-xs text-muted-foreground mt-1">Motivo: {period.reason}</p>}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openUnavailabilityForm(operator.id, period)}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Modifica periodo</span>
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveUnavailability(operator.id, period.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                            <span className="sr-only">Rimuovi periodo</span>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
