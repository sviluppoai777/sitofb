# 📋 Strategia Consensi - Riepilogo Completo

## 🎯 Obiettivo

Salvare i consensi **SOLO quando l'utente prenota**, non quando accetta il banner cookie iniziale.

---

## 🔄 Flusso Completo

### 1. Utente Arriva sul Sito

```
Utente → Homepage
  ↓
Banner Cookie appare
  ↓
Utente clicca "Accetta tutti" o "Rifiuta tutti"
  ↓
✅ Salvataggio in localStorage
❌ NON salvare in database (non abbiamo ancora i dati utente)
```

### 2. Utente Prenota

```
Utente → /book
  ↓
Compila form:
  - Nome: "Mario Rossi"
  - Email: "mario@email.com"
  - Telefono: "+39 333 1234567"
  - Servizio, Operatore, Data, Ora
  ↓
Seleziona consensi:
  ☐ Marketing
  ☐ Profilazione
  ☑ Privacy Policy (obbligatorio)
  ↓
Clicca "Conferma Prenotazione"
  ↓
✅ Salva prenotazione in `bookings`
✅ Salva consensi in `booking_consents` con dati completi
✅ Track evento in `user_behaviors` con dati completi
```

---

## 📊 Collections Database

### 1. `bookings` - Prenotazioni

```javascript
bookings/booking_xyz789
  ├── userName: "Mario Rossi"
  ├── userEmail: "mario@email.com"
  ├── userPhone: "+39 333 1234567"
  ├── appointmentDate: "2025-10-20"
  ├── appointmentTime: "10:00"
  ├── serviceId: "taglio"
  ├── operatorId: "francesco"
  └── status: "confirmed"
```

### 2. `booking_consents` - Consensi Prenotazione

```javascript
booking_consents/consent_abc123
  ├── userName: "Mario Rossi"
  ├── userEmail: "mario@email.com"
  ├── userPhone: "+39 333 1234567"
  ├── bookingId: "booking_xyz789"        // ← Collegato
  ├── marketingConsent: false            // Checkbox marketing
  ├── profilingConsent: false            // Checkbox profilazione
  ├── privacyPolicyAccepted: true        // Checkbox privacy
  ├── termsAccepted: true
  ├── consentDate: Timestamp
  └── createdAt: Timestamp
```

### 3. `user_behaviors` - Tracking Eventi

```javascript
user_behaviors/behavior_def456
  ├── userName: "Mario Rossi"
  ├── userEmail: "mario@email.com"
  ├── userPhone: "+39 333 1234567"
  ├── eventType: "booking_success"
  ├── eventName: "booking_success"
  ├── eventData: { bookingId: "booking_xyz789" }
  ├── pagePath: "/book"
  ├── timestamp: Timestamp
  └── userAgent: "Mozilla/5.0..."
```

### 4. `privacy_consents` - NON USATA

```
❌ Collection disabilitata
Non salviamo consensi dal banner cookie perché non abbiamo i dati utente
```

---

## 🔧 Implementazione

### Cookie Banner (Disabilitato Database)

**File:** `src/components/cookie/cookie-consent-context.tsx`

```typescript
async function saveToDatabase(prefs: CookiePreferences, userId?: string) {
  // DISABILITATO: Non salvare consensi dal banner cookie
  // I consensi verranno salvati in booking_consents durante la prenotazione
  console.log('Cookie preferences saved to localStorage only');
}
```

**Risultato:**
- ✅ Salva in localStorage (per funzionalità cookie)
- ❌ NON salva in database (non abbiamo dati utente)

### Booking Form (Salva Tutto)

**File:** `src/components/booking/booking-form.tsx` (da implementare)

```typescript
const handleSubmit = async () => {
  const userData = {
    userName: formData.userName,
    userEmail: formData.userEmail,
    userPhone: formData.userPhone,
  };
  
  // 1. Track tentativo prenotazione
  await trackBookingAttempt(serviceId, operatorId, userData);
  
  // 2. Crea prenotazione
  const bookingId = await addBooking({ ... });
  
  // 3. ✅ SALVA CONSENSI (SOLO QUI)
  await saveBookingConsent({
    userName: formData.userName,
    userEmail: formData.userEmail,
    userPhone: formData.userPhone,
    bookingId: bookingId,
    marketingConsent: consents.marketingConsent,
    profilingConsent: consents.profilingConsent,
    privacyPolicyAccepted: consents.privacyPolicyAccepted,
    termsAccepted: true,
    userAgent: navigator.userAgent,
    source: 'web',
  });
  
  // 4. Track successo
  await trackBookingSuccess(bookingId, userData);
};
```

---

## ✅ Vantaggi di Questa Strategia

### Per il Business
- 📧 Solo dati reali (chi prenota)
- ✅ Dati completi (nome, email, telefono)
- 🎯 Consensi marketing verificati
- 📊 Statistiche accurate

### Per GDPR
- ✅ Consenso esplicito durante prenotazione
- ✅ Dati completi per audit trail
- ✅ Collegamento prenotazione-consensi
- ✅ Nessun dato parziale o incompleto

### Per gli Utenti
- 🔒 Privacy rispettata
- ✅ Controllo sui consensi
- 📝 Trasparenza totale
- 🚫 No spam (solo se accettato)

---

## 🔍 Query Utili

### Tutti i consensi marketing

```
Collection: booking_consents
Filter: marketingConsent == true
→ Lista email per campagne marketing
```

### Utenti che hanno prenotato

```
Collection: booking_consents
→ Tutti hanno prenotato (collection popolata solo alla prenotazione)
```

### Eventi di un utente

```
Collection: user_behaviors
Filter: userEmail == "mario@email.com"
Order by: timestamp desc
→ Storico completo eventi
```

### Prenotazioni con consensi

```
1. Leggi prenotazione da `bookings`
2. Cerca consensi in `booking_consents` con bookingId
3. Hai prenotazione + consensi collegati
```

---

## 📋 Checklist Implementazione

### ✅ Completato
- [x] Disabilitato salvataggio database dal banner cookie
- [x] Interfacce TypeScript aggiornate
- [x] Funzioni `saveBookingConsent()` create
- [x] Funzioni tracking aggiornate con dati utente
- [x] Firestore Rules configurate
- [x] Documentazione completa

### 🔄 Da Fare
- [ ] Integrare `saveBookingConsent()` nel booking form
- [ ] Aggiungere 3 checkbox consensi nel form
- [ ] Validare privacy policy obbligatoria
- [ ] Testare salvataggio in Firebase Console
- [ ] Deploy Firestore Rules

---

## 🚀 Test

### 1. Test Banner Cookie

```
1. Apri sito in incognito
2. Accetta/Rifiuta cookie
3. ✅ Verifica: Salvato in localStorage
4. ✅ Verifica: NON appare in Firebase Console
5. ✅ Verifica: Nessun errore in console
```

### 2. Test Prenotazione

```
1. Vai su /book
2. Compila form completo
3. Seleziona/deseleziona consensi
4. Clicca "Conferma Prenotazione"
5. ✅ Verifica: Prenotazione in `bookings`
6. ✅ Verifica: Consensi in `booking_consents`
7. ✅ Verifica: Eventi in `user_behaviors`
8. ✅ Verifica: Tutti con dati completi (nome, email, telefono)
```

---

## 📞 Supporto

**File importanti:**
- `src/components/cookie/cookie-consent-context.tsx` - Banner cookie (database disabilitato)
- `src/lib/bookingConsents.ts` - Funzioni consensi prenotazione
- `src/lib/privacyTracking.ts` - Funzioni tracking eventi
- `firestore.rules` - Regole sicurezza
- `IMPLEMENTAZIONE_CONSENSI_PRENOTAZIONE.md` - Guida implementazione

**Prossimi passi:**
1. Integra nel booking form
2. Testa che funzioni
3. Deploy rules: `firebase deploy --only firestore:rules`

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Stato:** ✅ Errore Risolto - Pronto per Implementazione
