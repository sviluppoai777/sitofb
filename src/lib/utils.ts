import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calcola tutti gli slot necessari per un servizio in base alla durata
 * @param startSlot - Slot iniziale (es. "17:00")
 * @param duration - Durata servizio in minuti (es. 60)
 * @returns Array di slot necessari (es. ["17:00", "17:30"])
 */
export function getSlotsNeededForService(startSlot: string, duration: number): string[] {
  const slots: string[] = [startSlot];
  
  // Helper per aggiungere minuti a un orario HH:mm
  const addMinutesToTime = (hhmm: string, mins: number): string => {
    const [h, m] = hhmm.split(':').map(Number);
    const date = new Date(0, 0, 1, h, m, 0, 0);
    date.setMinutes(date.getMinutes() + mins);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };
  
  let currentSlot = startSlot;
  let remainingDuration = duration - 30; // Il primo slot è già incluso
  
  // Aggiungi slot ogni 30 minuti fino a coprire tutta la durata
  while (remainingDuration > 0) {
    currentSlot = addMinutesToTime(currentSlot, 30);
    slots.push(currentSlot);
    remainingDuration -= 30;
  }
  
  return slots;
}
