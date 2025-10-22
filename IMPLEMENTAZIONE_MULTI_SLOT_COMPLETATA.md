# ✅ Implementazione Multi-Slot Completata

## 🎯 Obiettivo Raggiunto

Sistema multi-slot implementato per supportare servizi da 60+ minuti (es. Combo Taglio + Barba 50 min) con sistema placeholder.

---

## 📋 Modifiche Applicate

### 1️⃣ TypeScript - Nuovi Campi Booking

**File:** `src/types/firestore.ts`

✅ Aggiunti campi all'interfaccia `Booking`:
```typescript
// ⚠️ NUOVO: Campi per sistema multi-slot (servizi 60+ minuti)
startTime?: string; // Slot iniziale (es. "17:00" per entrambi i documenti)
isPrimary?: boolean; // true solo per il primo slot (prenotazione reale)
isPlaceholder?: boolean; // true per slot secondari (placeholder)
linkedToUserId?: string; // Solo placeholder: userId reale della prenotazione
linkedToSlot?: string; // Solo placeholder: slot primario collegato
slotIndex?: number; // 0, 1, 2... (indice dello slot nella sequenza)
```

### 2️⃣ Helper Function - Calcolo Slot

**File:** `src/lib/utils.ts`

✅ Aggiunta funzione `getSlotsNeededForService()`:
```typescript
/**
 * Calcola tutti gli slot necessari per un servizio in base alla durata
 * @param startSlot - Slot iniziale (es. "17:00")
 * @param duration - Durata servizio in minuti (es. 60)
 * @returns Array di slot necessari (es. ["17:00", "17:30"])
 */
export function getSlotsNeededForService(startSlot: string, duration: number): string[]
```

**Esempio:**
- Input: `("17:00", 60)`
- Output: `["17:00", "17:30"]`

### 3️⃣ Backend - Salvataggio Multi-Documento

**File:** `src/lib/firebaseService.ts`

✅ Modificata funzione `addBooking()`:
- Calcola slot necessari con `getSlotsNeededForService()`
- Usa `writeBatch()` per creare documenti multipli
- **Slot primario (index 0):** Dati reali utente, `isPrimary: true`
- **Slot secondari (index > 0):** Placeholder con `userId: "SYSTEM_BLOCKED_SLOT"`, `isPlaceholder: true`

**Esempio Combo 50 min alle 17:00:**

```javascript
// Documento 1 - PRIMARIO
{
  appointmentTime: "17:00",
  startTime: "17:00",
  userName: "Mario Rossi",
  userEmail: "mario@email.com",
  isPrimary: true,
  isPlaceholder: false,
  slotIndex: 0
}

// Documento 2 - PLACEHOLDER
{
  appointmentTime: "17:30",
  startTime: "17:00",
  userName: "Slot Occupato",
  userEmail: "",
  userId: "SYSTEM_BLOCKED_SLOT",
  isPrimary: false,
  isPlaceholder: true,
  linkedToUserId: "mario@email.com",
  linkedToSlot: "17:00",
  slotIndex: 1
}
```

### 4️⃣ Frontend - Verifica Slot Disponibili

**File:** `src/components/booking/booking-form.tsx`

✅ Modificata query `availableSlots`:
- Import `getSlotsNeededForService` da `@/lib/utils`
- Ottiene durata servizio selezionato
- Per ogni slot, calcola tutti gli slot consecutivi necessari
- Verifica che **TUTTI** gli slot consecutivi siano liberi
- Slot disponibile solo se tutti i sub-slot sono liberi

**Logica:**
```typescript
// Ottieni durata servizio
const selectedService = mergedServices.find(s => s.id === selectedServiceId);
const serviceDuration = selectedService?.duration || 30;

// Per ogni slot, verifica disponibilità
const slotsNeeded = getSlotsNeededForService(slot.time, serviceDuration);
const allSlotsAvailable = !slotsNeeded.some(neededSlot => 
  operatorBookedTimes.includes(neededSlot)
);

return {
  ...slot,
  isAvailable: allSlotsAvailable && !isPast && !isTimeUnavailable
};
```

---

## 🧪 Test Scenario

### Scenario: Combo Taglio + Barba (50 min)

**Setup:**
- Servizio: serv3 (Combo Taglio + Barba)
- Durata: 50 minuti
- Slot selezionato: 17:00

**Risultato Atteso:**

#### Firestore (2 documenti creati):
```javascript
bookings/doc1
  ├── appointmentTime: "17:00"
  ├── startTime: "17:00"
  ├── userName: "Mario Rossi"
  ├── userEmail: "mario@email.com"
  ├── isPrimary: true
  ├── isPlaceholder: false
  └── slotIndex: 0

bookings/doc2
  ├── appointmentTime: "17:30"
  ├── startTime: "17:00"
  ├── userName: "Slot Occupato"
  ├── userId: "SYSTEM_BLOCKED_SLOT"
  ├── isPrimary: false
  ├── isPlaceholder: true
  ├── linkedToUserId: "mario@email.com"
  ├── linkedToSlot: "17:00"
  └── slotIndex: 1
```

#### Visualizzazione Slot:
```
16:30 ✅ Disponibile
17:00 🚫 Occupato (prenotazione primaria)
17:30 🚫 Occupato (placeholder)
18:00 ✅ Disponibile
```

#### Tentativo prenotazione 16:30 (Taglio 30 min):
- ✅ Disponibile (16:30 libero, 17:00 occupato ma non serve)

#### Tentativo prenotazione 16:30 (Combo 50 min):
- ❌ NON Disponibile (16:30 libero, ma 17:00 occupato)

---

## 📊 Vantaggi Sistema

### ✅ Prevenzione Sovrapposizioni
- Servizi 60+ minuti occupano correttamente tutti gli slot necessari
- Impossibile prenotare slot che si sovrappongono

### ✅ Notifiche Corrette
- Solo 1 email/notifica (documento primario)
- Placeholder non generano notifiche

### ✅ Visualizzazione Pulita
- Admin vede solo prenotazioni primarie (filtrando `isPrimary: true`)
- Utente vede solo le sue prenotazioni reali

### ✅ Cancellazione Facile
- Cancellando documento primario, i placeholder possono essere rimossi automaticamente
- Query: `where('linkedToSlot', '==', slotPrimario)`

---

## 🔧 Come Testare

### Step 1: Aggiorna servizio Combo in Firebase

```bash
# Firebase Console
1. Vai su Firestore Database
2. Collection: services
3. Documento: serv3
4. Verifica/Aggiorna:
   - duration: 50 (o 60 per test più evidenti)
```

### Step 2: Riavvia server

```bash
npm run dev
```

### Step 3: Testa prenotazione Combo

1. Vai su http://localhost:3001/book
2. Seleziona barbiere
3. Seleziona "Combo Taglio + Barba"
4. Seleziona data
5. **Osserva:** Alcuni slot sono disabilitati se non hanno abbastanza spazio consecutivo
6. Seleziona uno slot disponibile (es. 17:00)
7. Compila dati e conferma

### Step 4: Verifica Firebase Console

```bash
# Firestore Database → bookings
# Dovresti vedere 2 documenti:

# Documento 1 (Primario):
appointmentTime: "17:00"
isPrimary: true
userName: "Mario Rossi"

# Documento 2 (Placeholder):
appointmentTime: "17:30"
isPlaceholder: true
userName: "Slot Occupato"
userId: "SYSTEM_BLOCKED_SLOT"
```

### Step 5: Testa sovrapposizione

1. Prova a prenotare alle 17:30 (Taglio 30 min)
2. **Risultato:** Slot disabilitato ✅
3. Prova a prenotare alle 16:30 (Combo 50 min)
4. **Risultato:** Slot disabilitato (perché 17:00 occupato) ✅

---

## 🎯 Checklist Verifica

- [ ] Servizio Combo ha durata 50+ minuti in Firebase
- [ ] Server riavviato
- [ ] Prenotazione Combo crea 2 documenti
- [ ] Documento primario ha dati reali
- [ ] Documento placeholder ha `userId: "SYSTEM_BLOCKED_SLOT"`
- [ ] Slot consecutivi sono disabilitati
- [ ] Impossibile prenotare slot sovrapposti
- [ ] Solo 1 email di conferma ricevuta

---

## 🔮 Prossimi Passi (Opzionali)

### 1. Admin Dashboard - Filtra Placeholder

**File:** `src/app/admin/page.tsx` (o dove gestisci prenotazioni)

```typescript
// Mostra solo prenotazioni primarie
const primaryBookings = allBookings.filter(b => 
  b.isPrimary !== false && !b.isPlaceholder
);
```

### 2. Cancellazione Automatica Placeholder

Quando cancelli una prenotazione primaria, cancella anche i placeholder:

```typescript
// Cancella prenotazione primaria
await deleteDoc(doc(db, 'bookings', bookingId));

// Trova e cancella placeholder collegati
const placeholders = await getDocs(
  query(
    collection(db, 'bookings'),
    where('linkedToSlot', '==', slotPrimario),
    where('isPlaceholder', '==', true)
  )
);

const batch = writeBatch(db);
placeholders.docs.forEach(doc => batch.delete(doc.ref));
await batch.commit();
```

### 3. Badge "COMBO" in Admin

```tsx
{booking.serviceName.includes('Combo') && (
  <Badge variant="secondary" className="ml-2">
    🔥 COMBO
  </Badge>
)}
```

---

## 📞 Supporto

**File modificati:**
1. ✅ `src/types/firestore.ts` - Interfaccia Booking
2. ✅ `src/lib/utils.ts` - Helper getSlotsNeededForService
3. ✅ `src/lib/firebaseService.ts` - addBooking con batch
4. ✅ `src/components/booking/booking-form.tsx` - Verifica slot consecutivi

**Cloud Functions:**
- ✅ Già aggiornate (restituiscono `isPrimary` e `isPlaceholder`)
- ✅ Già deployate

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Stato:** ✅ Implementazione Completata - Pronto per Test
