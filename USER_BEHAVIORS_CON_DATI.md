# 📊 User Behaviors con Dati Utente Completi

## 🎯 Obiettivo

Salvare in `user_behaviors` **nome, cognome, email e telefono** invece del solo UID quando tracki eventi.

## 📊 Struttura Dati Aggiornata

### Collection: `user_behaviors`

```javascript
// Documento user_behaviors/{behaviorId}
{
  id: "yUWgrPMAYQVrCHYyPj8",
  sessionId: "session_1760476652684_t2prinf2loh",
  
  // ✅ DATI UTENTE COMPLETI (invece di solo userId)
  userName: "Mario Rossi",
  userEmail: "mario.rossi@esempio.com",
  userPhone: "+39 333 1234567",
  userId: "f4ByoeZCpkTueZisaqFMrcqgjXB3", // Opzionale
  
  // Event details
  eventType: "cookie_change",
  eventName: "cookie_preferences_updated",
  eventData: {
    preferences: {
      analytics: true,
      marketing: true,
      necessary: true
    }
  },
  
  // Page context
  pagePath: "/book",
  pageTitle: "Prenota Appuntamento Online - Taglio Corto Barber Shop Monopoli",
  referrer: "",
  
  // Metadata
  timestamp: Timestamp,
  userAgent: "Mozilla/5.0..."
}
```

---

## 🔧 Come Usare

### Scenario 1: Tracking Durante Prenotazione

```typescript
import { 
  trackBookingAttempt, 
  trackBookingSuccess 
} from '@/lib/privacyTracking';

// Nel form di prenotazione
const handleSubmit = async () => {
  const userData = {
    userName: formData.userName,
    userEmail: formData.userEmail,
    userPhone: formData.userPhone,
  };
  
  // 1. Track tentativo prenotazione
  await trackBookingAttempt(
    formData.selectedService,
    formData.selectedOperator,
    userData  // ✅ Passa dati completi
  );
  
  try {
    // 2. Crea prenotazione
    const bookingId = await addBooking({ ... });
    
    // 3. Track successo
    await trackBookingSuccess(bookingId, userData);
    
  } catch (error) {
    // Track errore se necessario
  }
};
```

### Scenario 2: Tracking Cookie Change

```typescript
import { trackCookieChange } from '@/lib/privacyTracking';

// Quando l'utente cambia preferenze cookie
const handleCookieUpdate = async () => {
  await trackCookieChange(
    {
      necessary: true,
      analytics: cookieConsent.analytics,
      marketing: cookieConsent.marketing,
    },
    {
      userName: formData.userName,      // ✅ Dati completi
      userEmail: formData.userEmail,
      userPhone: formData.userPhone,
    }
  );
};
```

### Scenario 3: Tracking Form Submit

```typescript
import { trackFormSubmit } from '@/lib/privacyTracking';

// Quando l'utente invia un form
const handleFormSubmit = async () => {
  await trackFormSubmit(
    'booking_form',
    {
      userName: "Mario Rossi",
      userEmail: "mario@email.com",
      userPhone: "+39 333 1234567",
    },
    {
      service: formData.selectedService,
      operator: formData.selectedOperator,
    }
  );
};
```

### Scenario 4: Tracking Page View

```typescript
import { trackPageView } from '@/lib/privacyTracking';

// Quando l'utente visita una pagina (dopo login o prenotazione)
useEffect(() => {
  if (formData.userEmail) {
    trackPageView('/book', {
      userName: formData.userName,
      userEmail: formData.userEmail,
      userPhone: formData.userPhone,
    });
  }
}, []);
```

---

## 📝 Esempio Completo: Booking Form con Tracking

```typescript
'use client';

import { useState } from 'react';
import { addBooking } from '@/lib/firebaseService';
import { saveBookingConsent } from '@/lib/bookingConsents';
import { 
  trackBookingAttempt, 
  trackBookingSuccess,
  trackCookieChange 
} from '@/lib/privacyTracking';

export default function BookingForm() {
  const [formData, setFormData] = useState({
    userName: '',
    userEmail: '',
    userPhone: '',
    // ... altri campi
  });
  
  const [consents, setConsents] = useState({
    marketingConsent: false,
    profilingConsent: false,
    privacyPolicyAccepted: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prepara dati utente per tracking
    const userData = {
      userName: formData.userName,
      userEmail: formData.userEmail,
      userPhone: formData.userPhone,
    };
    
    try {
      // 1. ✅ Track tentativo prenotazione con dati completi
      await trackBookingAttempt(
        formData.selectedService,
        formData.selectedOperator,
        userData
      );
      
      // 2. Crea prenotazione
      const bookingId = await addBooking({
        userName: formData.userName,
        userEmail: formData.userEmail,
        userPhone: formData.userPhone,
        // ... altri campi
      });
      
      // 3. Salva consensi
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
      
      // 4. ✅ Track successo con dati completi
      await trackBookingSuccess(bookingId, userData);
      
      // 5. ✅ Track cambio cookie (se accettati)
      if (consents.marketingConsent || consents.profilingConsent) {
        await trackCookieChange(
          {
            necessary: true,
            analytics: consents.profilingConsent,
            marketing: consents.marketingConsent,
          },
          userData
        );
      }
      
      alert('Prenotazione confermata!');
      
    } catch (error) {
      console.error('Errore:', error);
      alert('Errore durante la prenotazione');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields... */}
    </form>
  );
}
```

---

## 📊 Risultato in Firebase

### Prima (SOLO UID)

```javascript
user_behaviors/abc123
  ├── userId: "f4ByoeZCpkTueZisaqFMrcqgjXB3"  // ❌ Solo UID
  ├── eventType: "booking_success"
  └── timestamp: Timestamp
```

### Dopo (DATI COMPLETI)

```javascript
user_behaviors/abc123
  ├── userName: "Mario Rossi"                  // ✅ Nome completo
  ├── userEmail: "mario.rossi@esempio.com"     // ✅ Email
  ├── userPhone: "+39 333 1234567"             // ✅ Telefono
  ├── userId: "f4ByoeZCpkTueZisaqFMrcqgjXB3"   // ✅ UID (opzionale)
  ├── eventType: "booking_success"
  ├── eventData: { bookingId: "booking_xyz" }
  └── timestamp: Timestamp
```

---

## 🔍 Query Firebase Console

### Vedere eventi di un utente specifico

**Per email:**
```
Collection: user_behaviors
Filter: userEmail == "mario.rossi@esempio.com"
Order by: timestamp desc
→ Storico completo eventi utente
```

**Per telefono:**
```
Collection: user_behaviors
Filter: userPhone == "+39 333 1234567"
→ Eventi associati a quel numero
```

**Per nome:**
```
Collection: user_behaviors
Filter: userName == "Mario Rossi"
→ Eventi di quell'utente
```

### Vedere tutti i booking success

```
Collection: user_behaviors
Filter: eventType == "booking_success"
→ Tutte le prenotazioni completate con dati utente
```

### Vedere chi ha cambiato cookie

```
Collection: user_behaviors
Filter: eventType == "cookie_change"
→ Utenti che hanno modificato preferenze cookie
```

---

## ✅ Vantaggi

### Per Analytics
- 📊 Dati completi per ogni evento
- 🔍 Ricerca per nome/email/telefono
- 📈 Analisi comportamento utente
- 🎯 Segmentazione precisa

### Per GDPR
- ✅ Audit trail completo
- ✅ Identificazione utente chiara
- ✅ Possibile contattare per diritto all'oblio
- ✅ Storico completo per ogni utente

### Per Marketing
- 📧 Lista email con comportamenti
- 📱 Lista telefoni con eventi
- 🎯 Targeting basato su azioni
- 📊 ROI campagne marketing

---

## 🔐 Privacy e Sicurezza

### Firestore Rules (già configurate)

```javascript
match /user_behaviors/{behaviorId} {
  allow create: if true;        // Chiunque può creare eventi
  allow update: if false;       // Immutabili
  allow read: if isAdmin();     // Solo admin legge
  allow list: if isAdmin();     // Solo admin lista
  allow delete: if isAdmin();   // Solo admin cancella
}
```

### Conformità GDPR

- ✅ Dati salvati solo se forniti
- ✅ Solo admin può leggere
- ✅ Eventi immutabili (audit trail)
- ✅ Possibile cancellare (diritto all'oblio)

---

## 📞 Quick Reference

**Tutte le funzioni tracking ora accettano `userData`:**

```typescript
// Struttura userData
const userData = {
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  userId?: string;  // Opzionale
};

// Esempi
await trackPageView('/book', userData);
await trackButtonClick('book_now', userData);
await trackFormSubmit('booking_form', userData, { ... });
await trackBookingAttempt(serviceId, operatorId, userData);
await trackBookingSuccess(bookingId, userData);
await trackBookingCancel(bookingId, userData);
await trackCookieChange(preferences, userData);
```

---

## 🎯 Quando Usare

### ✅ USA tracking con dati completi quando:
- Utente compila form prenotazione
- Utente cambia preferenze cookie
- Utente completa azione importante
- Hai già i dati utente disponibili

### ❌ NON usare tracking con dati quando:
- Utente naviga anonimo
- Non hai ancora raccolto dati
- Pagina iniziale (prima del form)

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Stato:** ✅ Implementato e Pronto
