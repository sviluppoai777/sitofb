# 📋 PRD: Sistema Combo Taglio + Barba

## 🎯 Obiettivo

Implementare un sistema di prenotazione combinata "Taglio + Barba" che:
1. Permette di prenotare entrambi i servizi in sequenza
2. Calcola automaticamente la durata totale
3. Blocca gli slot necessari per entrambi i servizi
4. Applica uno sconto sul prezzo totale
5. Gestisce la disponibilità considerando entrambi i servizi

---

## 📊 Analisi Situazione Attuale

### Servizi Esistenti

Dalla memoria SEO, i servizi attuali sono:
- **serv1**: Taglio Capelli (30 min, €20)
- **serv2**: Modellatura Barba (20 min, €15)
- **serv3**: Combo Taglio + Barba (50 min, €30)
- **serv4**: Altro servizio

### Sistema Prenotazione Attuale

**File:** `src/components/booking/booking-form.tsx`
- Selezione singolo servizio
- Calcolo slot disponibili per un servizio
- Durata fissa per servizio

**File:** `src/lib/firebaseService.ts`
- `addBooking()` - Crea prenotazione singola
- `getServices()` - Ottiene lista servizi
- `getBarbers()` - Ottiene lista barbieri

**File:** `src/lib/cloudFunctions.ts`
- `getOccupiedSlots()` - Ottiene slot occupati

---

## 🎨 Design Proposto

### 1. Interfaccia Utente

#### Opzione A: Radio Button (Consigliata)

```
┌─────────────────────────────────────────┐
│ Seleziona Servizio                      │
├─────────────────────────────────────────┤
│ ○ Taglio Capelli                        │
│   30 min • €20                          │
│                                         │
│ ○ Modellatura Barba                     │
│   20 min • €15                          │
│                                         │
│ ● Combo Taglio + Barba  🔥 RISPARMIA!  │
│   50 min • €30 (invece di €35)          │
│   ✓ Taglio Capelli                      │
│   ✓ Modellatura Barba                   │
└─────────────────────────────────────────┘
```

#### Opzione B: Checkbox Multipli

```
┌─────────────────────────────────────────┐
│ Seleziona Servizi                       │
├─────────────────────────────────────────┤
│ ☑ Taglio Capelli                        │
│   30 min • €20                          │
│                                         │
│ ☑ Modellatura Barba                     │
│   20 min • €15                          │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 💡 Combo Taglio + Barba              │ │
│ │ Totale: 50 min • €30                 │ │
│ │ Risparmi: €5                         │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

**Raccomandazione:** Opzione A (più semplice per l'utente)

---

## 🔧 Implementazione Tecnica

### 1. Modifica Database

#### Collection: `services`

**Documento esistente serv3:**
```javascript
services/serv3
  ├── id: "serv3"
  ├── name: "Combo Taglio + Barba"
  ├── description: "Taglio capelli + modellatura barba"
  ├── duration: 50  // minuti
  ├── price: 30     // euro
  ├── isCombo: true  // ✅ NUOVO
  ├── comboServices: ["serv1", "serv2"]  // ✅ NUOVO
  ├── discount: 5    // ✅ NUOVO (€35 - €30)
  └── order: 3
```

### 2. Modifica Interfaccia TypeScript

**File:** `src/types/index.ts` o `src/types/firestore.ts`

```typescript
export interface Service {
  id: string;
  name: string;
  description: string;
  duration: number; // minuti
  price: number;    // euro
  order?: number;
  
  // ✅ NUOVO: Campi per combo
  isCombo?: boolean;
  comboServices?: string[]; // IDs dei servizi inclusi
  discount?: number;        // Sconto applicato
}
```

### 3. Modifica Form Prenotazione

**File:** `src/components/booking/booking-form.tsx`

#### Modifiche necessarie:

**A. Aggiungere badge "COMBO" ai servizi combo:**

```typescript
{servicesForSelectedOperator.map((service) => (
  <SelectItem key={service.id} value={service.id}>
    <div className="flex items-center justify-between w-full">
      <span>{service.name}</span>
      {service.isCombo && (
        <Badge variant="secondary" className="ml-2">
          🔥 COMBO
        </Badge>
      )}
    </div>
    <div className="text-xs text-muted-foreground">
      {service.duration} min • €{service.price}
      {service.isCombo && service.discount && (
        <span className="text-green-600 ml-2">
          Risparmi €{service.discount}
        </span>
      )}
    </div>
  </SelectItem>
))}
```

**B. Mostrare dettagli combo quando selezionato:**

```typescript
{selectedService?.isCombo && (
  <Alert className="mt-4">
    <InfoIcon className="h-4 w-4" />
    <AlertTitle>Combo Selezionata</AlertTitle>
    <AlertDescription>
      Questo servizio include:
      <ul className="list-disc list-inside mt-2">
        {selectedService.comboServices?.map(serviceId => {
          const includedService = mergedServices.find(s => s.id === serviceId);
          return (
            <li key={serviceId}>
              ✓ {includedService?.name} ({includedService?.duration} min)
            </li>
          );
        })}
      </ul>
      <p className="mt-2 font-semibold text-green-600">
        Risparmi €{selectedService.discount} rispetto ai servizi singoli!
      </p>
    </AlertDescription>
  </Alert>
)}
```

### 4. Calcolo Slot Disponibili

**File:** `src/components/booking/booking-form.tsx`

**Problema:** Attualmente il sistema calcola slot per un singolo servizio. Per la combo, dobbiamo verificare che ci siano abbastanza slot consecutivi liberi.

**Soluzione:**

```typescript
const { data: availableSlots = [], isLoading: isLoadingSlots } = useQuery({
  queryKey: ['availableSlots', selectedDate, selectedOperatorId, selectedServiceId],
  queryFn: async () => {
    if (!selectedDate || !selectedOperatorId || !selectedServiceId) return [];
    
    const operator = barbers.find(b => b.id === selectedOperatorId);
    const service = mergedServices.find(s => s.id === selectedServiceId);
    
    if (!operator || !service) return [];
    
    // Ottieni slot occupati
    const occupiedSlots = await getOccupiedSlots(
      selectedOperatorId,
      format(selectedDate, 'yyyy-MM-dd')
    );
    
    // Genera tutti gli slot possibili
    const dayOfWeek = getDay(selectedDate);
    const schedule = operator.weeklySchedule?.[dayOfWeek];
    
    if (!schedule || !schedule.isOpen) return [];
    
    const allSlots = generateTimeSlots(
      schedule.start,
      schedule.end,
      15, // intervallo 15 minuti
      selectedDate
    );
    
    // ✅ NUOVO: Per combo, verifica slot consecutivi
    if (service.isCombo) {
      return allSlots.map(slot => {
        const slotTime = parseISO(`${format(selectedDate, 'yyyy-MM-dd')}T${slot.time}`);
        const requiredSlots = Math.ceil(service.duration / 15); // Numero slot necessari
        
        // Verifica che tutti gli slot consecutivi siano liberi
        let allFree = true;
        for (let i = 0; i < requiredSlots; i++) {
          const checkTime = addMinutes(slotTime, i * 15);
          const checkTimeStr = format(checkTime, 'HH:mm');
          
          const isOccupied = occupiedSlots.some(occupied => 
            occupied.time === checkTimeStr
          );
          
          if (isOccupied) {
            allFree = false;
            break;
          }
        }
        
        return {
          ...slot,
          isAvailable: allFree && !isPast(slotTime)
        };
      });
    }
    
    // Logica normale per servizi singoli
    return allSlots.map(slot => {
      const isBooked = occupiedSlots.some(occupied => occupied.time === slot.time);
      const slotTime = parseISO(`${format(selectedDate, 'yyyy-MM-dd')}T${slot.time}`);
      const isPastSlot = isBefore(slotTime, new Date());
      
      return {
        ...slot,
        isAvailable: !isBooked && !isPastSlot
      };
    });
  },
  enabled: !!selectedDate && !!selectedOperatorId && !!selectedServiceId,
});
```

### 5. Salvataggio Prenotazione

**File:** `src/lib/firebaseService.ts`

La funzione `addBooking()` già salva `serviceId`, quindi non serve modificarla. Il sistema capirà automaticamente che è una combo dal campo `isCombo` del servizio.

**Opzionale:** Aggiungere campo per tracciare i servizi inclusi:

```typescript
export const addBooking = async (bookingData: ...): Promise<string> => {
  // ... codice esistente ...
  
  const service = services.find(s => s.id === bookingData.serviceId);
  
  const docData: any = {
    ...bookingData,
    operatorName: barber.name,
    serviceName: service.name,
    serviceDuration: service.duration,
    // ✅ NUOVO: Aggiungi info combo
    isCombo: service.isCombo || false,
    comboServices: service.comboServices || [],
    status: 'confirmed' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  
  // ... resto del codice ...
};
```

### 6. Visualizzazione Admin

**File:** `src/app/admin/page.tsx` (o dove gestisci le prenotazioni)

**Mostrare badge "COMBO" nelle prenotazioni:**

```typescript
{booking.isCombo && (
  <Badge variant="secondary" className="ml-2">
    🔥 COMBO
  </Badge>
)}
```

---

## 📊 Struttura Dati Finale

### Prenotazione Combo

```javascript
bookings/booking_xyz789
  ├── userName: "Mario Rossi"
  ├── userEmail: "mario@email.com"
  ├── userPhone: "+39 333 1234567"
  ├── appointmentDate: "2025-10-20"
  ├── appointmentTime: "10:00"
  ├── operatorId: "francesco"
  ├── operatorName: "Francesco"
  ├── serviceId: "serv3"
  ├── serviceName: "Combo Taglio + Barba"
  ├── serviceDuration: 50
  ├── isCombo: true              // ✅ NUOVO
  ├── comboServices: ["serv1", "serv2"]  // ✅ NUOVO
  ├── status: "confirmed"
  └── createdAt: Timestamp
```

---

## 🎨 UI/UX Miglioramenti

### 1. Badge Visivo

```tsx
import { Badge } from "@/components/ui/badge";

{service.isCombo && (
  <Badge variant="secondary" className="bg-orange-100 text-orange-800">
    🔥 RISPARMIA €{service.discount}
  </Badge>
)}
```

### 2. Alert Info Combo

```tsx
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoIcon } from "lucide-react";

{selectedService?.isCombo && (
  <Alert className="border-orange-200 bg-orange-50">
    <InfoIcon className="h-4 w-4 text-orange-600" />
    <AlertTitle className="text-orange-900">
      Hai scelto la Combo!
    </AlertTitle>
    <AlertDescription className="text-orange-800">
      Risparmi €{selectedService.discount} prenotando insieme 
      taglio e barba. Durata totale: {selectedService.duration} minuti.
    </AlertDescription>
  </Alert>
)}
```

### 3. Prezzo Barrato

```tsx
{service.isCombo && service.discount && (
  <div className="flex items-center gap-2">
    <span className="text-sm text-muted-foreground line-through">
      €{service.price + service.discount}
    </span>
    <span className="text-lg font-bold text-green-600">
      €{service.price}
    </span>
  </div>
)}
```

---

## 🧪 Testing

### Test Case 1: Selezione Combo

1. Vai su `/book`
2. Seleziona barbiere
3. Seleziona "Combo Taglio + Barba"
4. Verifica che appaia badge "COMBO"
5. Verifica che mostri durata 50 min
6. Verifica che mostri prezzo €30
7. Verifica che mostri "Risparmi €5"

### Test Case 2: Slot Disponibili

1. Seleziona combo
2. Seleziona data
3. Verifica che gli slot mostrati abbiano almeno 50 min liberi consecutivi
4. Slot che iniziano vicino alla pausa pranzo non devono essere disponibili se la combo sforerebbe

### Test Case 3: Prenotazione Combo

1. Completa prenotazione combo
2. Verifica in Firebase Console:
   - `bookings` contiene `isCombo: true`
   - `comboServices: ["serv1", "serv2"]`
3. Verifica che l'email di conferma menzioni entrambi i servizi

### Test Case 4: Admin Dashboard

1. Login admin
2. Vai su dashboard prenotazioni
3. Verifica che le combo abbiano badge "COMBO"
4. Verifica durata corretta (50 min)

---

## 📋 Checklist Implementazione

### Fase 1: Database (5 min)
- [ ] Aggiorna documento `services/serv3` con campi combo
- [ ] Verifica che `isCombo: true`
- [ ] Verifica che `comboServices: ["serv1", "serv2"]`
- [ ] Verifica che `discount: 5`

### Fase 2: TypeScript (10 min)
- [ ] Aggiorna interfaccia `Service` con campi opzionali
- [ ] Aggiorna interfaccia `Booking` con campi opzionali

### Fase 3: Form Prenotazione (30 min)
- [ ] Aggiungi badge "COMBO" nella selezione servizi
- [ ] Aggiungi alert info quando combo selezionata
- [ ] Modifica calcolo slot disponibili per combo
- [ ] Testa che slot consecutivi siano verificati

### Fase 4: Backend (15 min)
- [ ] Modifica `addBooking()` per salvare campi combo
- [ ] Testa che prenotazione salvi correttamente

### Fase 5: UI/UX (20 min)
- [ ] Aggiungi badge nelle card servizi
- [ ] Aggiungi prezzo barrato
- [ ] Aggiungi indicatore risparmio
- [ ] Testa responsive mobile

### Fase 6: Admin (15 min)
- [ ] Aggiungi badge "COMBO" in lista prenotazioni
- [ ] Verifica durata corretta visualizzata
- [ ] Testa filtri e ricerca

### Fase 7: Testing (20 min)
- [ ] Test completo flusso prenotazione
- [ ] Test slot disponibili
- [ ] Test email conferma
- [ ] Test admin dashboard

**Tempo totale stimato:** ~2 ore

---

## 🚀 Deployment

### Step 1: Aggiorna Servizio in Firebase

```bash
# Manualmente in Firebase Console
1. Vai su Firestore Database
2. Collection: services
3. Documento: serv3
4. Aggiungi campi:
   - isCombo: true
   - comboServices: ["serv1", "serv2"]
   - discount: 5
```

### Step 2: Deploy Codice

```bash
npm run build
# Verifica che compili senza errori

# Se usi Vercel/Netlify
git add .
git commit -m "feat: add combo taglio+barba system"
git push
```

### Step 3: Test Produzione

1. Vai sul sito live
2. Testa prenotazione combo
3. Verifica email
4. Verifica admin dashboard

---

## 📊 Metriche di Successo

### KPI da Monitorare

1. **Tasso di conversione combo:**
   - % prenotazioni combo vs singole
   - Target: >30% delle prenotazioni

2. **Revenue per prenotazione:**
   - Media revenue combo vs singoli
   - Target: +20% revenue medio

3. **Soddisfazione cliente:**
   - Feedback su combo
   - Target: >4.5/5 stelle

### Query Analytics

```typescript
// Conta prenotazioni combo
const comboBookings = await getDocs(
  query(
    collection(db, 'bookings'),
    where('isCombo', '==', true)
  )
);

console.log(`Prenotazioni combo: ${comboBookings.size}`);
```

---

## 🔮 Future Enhancements

### Fase 2 (Opzionale)

1. **Combo Personalizzate:**
   - Utente sceglie quali servizi combinare
   - Sistema calcola sconto automatico

2. **Pacchetti Multipli:**
   - Combo 3 servizi
   - Combo mensili

3. **Loyalty Program:**
   - Dopo 5 combo, una gratis
   - Punti fedeltà

4. **Notifiche Push:**
   - "Prova la combo e risparmia €5!"
   - Offerte personalizzate

---

## 📞 Supporto

**File principali da modificare:**
1. `src/components/booking/booking-form.tsx` - Form prenotazione
2. `src/lib/firebaseService.ts` - Backend logic
3. `src/types/firestore.ts` - Interfacce TypeScript
4. Firebase Console - Aggiorna servizio serv3

**Documentazione:**
- [Next.js Forms](https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations)
- [Firebase Queries](https://firebase.google.com/docs/firestore/query-data/queries)
- [React Hook Form](https://react-hook-form.com/)

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Autore:** Cascade AI  
**Stato:** ✅ Pronto per Implementazione
