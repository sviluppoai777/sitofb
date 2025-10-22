# 📋 Summary: Sistema Consensi Prenotazione Guest

## ✅ Cosa È Stato Creato

### 📊 Nuova Collection: `booking_consents`

Salva i consensi di **ogni utente guest** che prenota sul sito (senza autenticazione).

```
booking_consents/
├── consent_001
│   ├── userName: "Mario Rossi"
│   ├── userEmail: "mario.rossi@esempio.com"
│   ├── userPhone: "+39 123 456 7890"
│   ├── bookingId: "booking_xyz789"
│   ├── marketingConsent: false ❌
│   ├── profilingConsent: false ❌
│   ├── privacyPolicyAccepted: true ✅
│   └── termsAccepted: true ✅
│
├── consent_002
│   ├── userName: "Laura Bianchi"
│   ├── userEmail: "laura.bianchi@esempio.com"
│   ├── marketingConsent: true ✅
│   └── ...
│
└── ...
```

---

## 📁 File Creati

### 1. `src/types/firestore.ts`
- ✅ Interfaccia `BookingConsent` aggiunta

### 2. `src/lib/bookingConsents.ts`
- ✅ `saveBookingConsent()` - Salva consensi durante prenotazione
- ✅ `getConsentsByEmail()` - Ottiene consensi di un utente
- ✅ `hasMarketingConsentByEmail()` - Verifica consenso marketing
- ✅ `getAllUsersWithMarketingConsent()` - Lista utenti per email marketing
- ✅ `getConsentStatistics()` - Calcola statistiche

### 3. `firestore.rules`
- ✅ Regole per collection `booking_consents`

### 4. Documentazione
- ✅ `GUIDA_BOOKING_CONSENTS.md` - Guida completa
- ✅ `SUMMARY_BOOKING_CONSENTS.md` - Questo file

---

## 🔧 Come Integrare nel Form

### Nel tuo `booking-form.tsx`

```typescript
import { saveBookingConsent } from '@/lib/bookingConsents';

// Aggiungi stati per consensi
const [marketingConsent, setMarketingConsent] = useState(false);
const [profilingConsent, setProfilingConsent] = useState(false);
const [privacyAccepted, setPrivacyAccepted] = useState(false);

// Nel handleSubmit, DOPO aver creato la prenotazione
const handleSubmit = async () => {
  // 1. Crea prenotazione
  const bookingId = await addBooking({ ... });
  
  // 2. Salva consensi
  await saveBookingConsent({
    userName: formData.userName,
    userEmail: formData.userEmail,
    userPhone: formData.userPhone,
    bookingId: bookingId,
    marketingConsent: marketingConsent,
    profilingConsent: profilingConsent,
    privacyPolicyAccepted: privacyAccepted,
    termsAccepted: true,
    userAgent: navigator.userAgent,
    source: 'web',
  });
  
  // 3. Mostra conferma
};
```

### Aggiungi Checkbox nel Form

```tsx
{/* Consenso Marketing */}
<Checkbox
  checked={marketingConsent}
  onCheckedChange={setMarketingConsent}
/>
<label>Consenso marketing e comunicazioni</label>

{/* Consenso Profilazione */}
<Checkbox
  checked={profilingConsent}
  onCheckedChange={setProfilingConsent}
/>
<label>Consenso profilazione</label>

{/* Privacy Policy (OBBLIGATORIO) */}
<Checkbox
  checked={privacyAccepted}
  onCheckedChange={setPrivacyAccepted}
  required
/>
<label>Privacy e trattamento dati *</label>
```

---

## 📊 Visualizzare Dati

### Firebase Console

```
1. Vai su https://console.firebase.google.com/
2. Progetto: tagliocorto-21825
3. Firestore Database
4. Collection: booking_consents
```

### Query Utili

**Utenti con consenso marketing:**
```
Filter: marketingConsent == true
→ Usa per campagne email
```

**Utenti senza consenso marketing:**
```
Filter: marketingConsent == false
→ NON inviare email marketing
```

**Consensi di un utente:**
```
Filter: userEmail == "mario.rossi@esempio.com"
→ Storico consensi
```

---

## 🔐 Sicurezza GDPR

### Firestore Rules

```javascript
match /booking_consents/{consentId} {
  allow create: if true;        // Guest possono creare
  allow update: if false;       // Immutabili
  allow read: if isAdmin();     // Solo admin legge
  allow list: if isAdmin();     // Solo admin lista
  allow delete: if isAdmin();   // Solo admin cancella (diritto oblio)
}
```

### Conformità

- ✅ Consenso esplicito richiesto
- ✅ Consensi granulari (marketing/profilazione separati)
- ✅ Privacy policy obbligatoria
- ✅ Consensi immutabili (audit trail)
- ✅ Solo admin può leggere
- ✅ Diritto all'oblio (admin può cancellare)

---

## 📋 Checklist Deploy

### Prima del Deploy
- [ ] Integrato `saveBookingConsent()` nel form
- [ ] Aggiunti checkbox consensi
- [ ] Testato in localhost
- [ ] Verificato salvataggio in Firebase Console

### Deploy
```bash
firebase deploy --only firestore:rules
```

### Dopo il Deploy
- [ ] Test su production
- [ ] Verifica consensi salvati
- [ ] Test email marketing (solo utenti con consenso)

---

## 🎯 Casi d'Uso

### 1. Inviare Email Marketing

```typescript
import { getAllUsersWithMarketingConsent } from '@/lib/bookingConsents';

const users = await getAllUsersWithMarketingConsent();

users.forEach(user => {
  sendEmail({
    to: user.userEmail,
    subject: "Offerta speciale!",
    body: "..."
  });
});
```

### 2. Verificare Prima di Inviare

```typescript
import { hasMarketingConsentByEmail } from '@/lib/bookingConsents';

const canSend = await hasMarketingConsentByEmail('mario.rossi@esempio.com');

if (canSend) {
  sendMarketingEmail('mario.rossi@esempio.com');
} else {
  console.log('Utente ha rifiutato marketing');
}
```

### 3. Statistiche Dashboard

```typescript
import { getConsentStatistics } from '@/lib/bookingConsents';

const stats = await getConsentStatistics();

// Mostra in dashboard admin
console.log(`Marketing: ${stats.marketing.percentage}%`);
console.log(`Profilazione: ${stats.profiling.percentage}%`);
```

---

## 🔄 Differenza con `privacy_consents`

| Aspetto | `privacy_consents` | `booking_consents` |
|---------|-------------------|-------------------|
| **Quando** | Banner cookie | Durante prenotazione |
| **Chi** | Tutti i visitatori | Solo chi prenota |
| **Cosa** | Cookie analytics/marketing | Consensi marketing/profilazione |
| **Identificazione** | sessionId | Email + Telefono |
| **Uso** | Tracking sito | Email marketing |

**Entrambe le collection sono necessarie e complementari!**

---

## ✅ Vantaggi

### Per il Business
- 📧 Lista email per marketing (solo consensi)
- 📊 Statistiche consensi
- 🎯 Profilazione utenti (se consentito)
- ✅ Conformità GDPR

### Per gli Utenti
- 🔒 Privacy rispettata
- ✅ Controllo sui consensi
- 📝 Trasparenza totale
- 🚫 No spam (solo se accettato)

### Per gli Sviluppatori
- 🛠️ Sistema semplice
- 📚 Documentazione completa
- 🔐 Sicuro by design
- 🚀 Pronto all'uso

---

## 📞 Quick Reference

**Salvare consensi:**
```typescript
import { saveBookingConsent } from '@/lib/bookingConsents';
await saveBookingConsent({ ... });
```

**Verificare consenso:**
```typescript
import { hasMarketingConsentByEmail } from '@/lib/bookingConsents';
const canSend = await hasMarketingConsentByEmail(email);
```

**Lista utenti marketing:**
```typescript
import { getAllUsersWithMarketingConsent } from '@/lib/bookingConsents';
const users = await getAllUsersWithMarketingConsent();
```

**Statistiche:**
```typescript
import { getConsentStatistics } from '@/lib/bookingConsents';
const stats = await getConsentStatistics();
```

---

**Versione:** 1.0  
**Data:** 14 Ottobre 2025  
**Stato:** ✅ Pronto per Deploy
