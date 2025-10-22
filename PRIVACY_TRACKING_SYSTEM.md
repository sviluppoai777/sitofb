# Sistema di Tracking Privacy e Comportamenti Utente

## 📋 Panoramica

Sistema completo GDPR-compliant per tracciare e analizzare:
- **Preferenze cookie** (necessari, analytics, marketing)
- **Accettazione termini e condizioni**
- **Comportamenti utente** (navigazione, click, form, prenotazioni)
- **Analytics privacy** per dashboard amministrativa

## 🗄️ Struttura Database

### Collection: `privacy_consents`

Memorizza tutti i consensi privacy degli utenti.

**Campi principali:**
```typescript
{
  id: string;                    // Document ID (sessionId)
  sessionId: string;             // Identificatore sessione univoco
  userId?: string;               // UID Firebase (se autenticato)
  userEmail?: string;            // Email (da form prenotazione)
  
  // Cookie preferences
  cookiePreferences: {
    necessary: boolean;          // Sempre true
    analytics: boolean;          // Cookie Google Analytics
    marketing: boolean;          // Cookie marketing/profilazione
  };
  cookieConsentDate: Timestamp;
  cookieConsentVersion: string;  // "v1.0"
  
  // Terms & Conditions
  termsAccepted?: boolean;
  termsAcceptedDate?: Timestamp;
  termsVersion?: string;
  
  // Privacy Policy
  privacyPolicyAccepted?: boolean;
  privacyPolicyAcceptedDate?: Timestamp;
  privacyPolicyVersion?: string;
  
  // Metadata
  ipAddress?: string;            // Per audit trail
  userAgent?: string;            // Browser/device info
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Indici consigliati:**
- `sessionId` (per query rapide)
- `userId` (per utenti registrati)
- `createdAt` (per ordinamento temporale)
- `cookiePreferences.analytics` (per filtri)
- `cookiePreferences.marketing` (per filtri)

### Collection: `user_behaviors`

Traccia ogni azione/evento dell'utente sul sito.

**Campi principali:**
```typescript
{
  id: string;                    // Document ID (auto-generato)
  sessionId: string;             // Identificatore sessione
  userId?: string;               // UID Firebase (se autenticato)
  
  // Event details
  eventType: 'page_view' | 'button_click' | 'form_submit' | 
             'booking_attempt' | 'booking_success' | 'booking_cancel' | 
             'cookie_change' | 'custom';
  eventName: string;             // Nome descrittivo evento
  eventData?: Record<string, any>; // Dati aggiuntivi specifici
  
  // Page context
  pagePath?: string;             // URL path corrente
  pageTitle?: string;            // Titolo pagina
  referrer?: string;             // Pagina precedente
  
  // Metadata
  timestamp: Timestamp;
  userAgent?: string;
  ipAddress?: string;
}
```

**Indici consigliati:**
- `sessionId` + `timestamp` (per timeline sessione)
- `userId` + `timestamp` (per timeline utente)
- `eventType` + `timestamp` (per filtri per tipo)
- `timestamp` (per query temporali)

## 🔐 Firestore Security Rules

```javascript
// Privacy Consents - Chiunque può creare, solo admin legge
match /privacy_consents/{consentId} {
  allow create: if true;
  allow update: if isAdmin() || request.resource.data.sessionId == resource.data.sessionId;
  allow read, list: if isAdmin();
  allow delete: if isAdmin();
}

// User Behaviors - Chiunque può creare, solo admin legge
match /user_behaviors/{behaviorId} {
  allow create: if true;
  allow update: if false;  // Immutabili
  allow read, list: if isAdmin();
  allow delete: if isAdmin();
}
```

## 🎯 Funzionalità Implementate

### 1. Tracking Automatico Cookie

Il componente `cookie-consent-context.tsx` salva automaticamente:
- Ogni scelta dell'utente (accetta tutto, rifiuta, personalizza)
- Timestamp della scelta
- User ID se autenticato
- Session ID per utenti guest

**Integrazione:**
```typescript
import { useCookieConsent } from '@/components/cookie/cookie-consent-context';

const { state, acceptAll, rejectAll, savePreferences } = useCookieConsent();
```

### 2. Tracking Comportamenti

Funzioni disponibili in `src/lib/privacyTracking.ts`:

```typescript
// Track page view
await trackPageView('/services', userId);

// Track button click
await trackButtonClick('book_now_button', userId);

// Track form submission
await trackFormSubmit('booking_form', userId, { serviceId: '123' });

// Track booking events
await trackBookingAttempt(serviceId, operatorId, userId);
await trackBookingSuccess(bookingId, userId);
await trackBookingCancel(bookingId, userId);

// Track cookie changes
await trackCookieChange(preferences, userId);

// Custom event
await trackUserBehavior({
  eventType: 'custom',
  eventName: 'special_action',
  eventData: { key: 'value' },
  userId,
});
```

### 3. Accesso Dati da Firebase Console

**Tutti i dati sono accessibili direttamente da Firebase Console:**

1. Vai su [Firebase Console](https://console.firebase.google.com/)
2. Seleziona il progetto `tagliocorto-21825`
3. Menu laterale → **Firestore Database**
4. Visualizza le collection:
   - `privacy_consents` - Tutti i consensi cookie e privacy
   - `user_behaviors` - Tutti gli eventi e comportamenti utente

**Filtri utili in Firebase Console:**

**Per vedere chi ha accettato Analytics:**
```
Collection: privacy_consents
Filter: cookiePreferences.analytics == true
```

**Per vedere chi ha rifiutato Marketing:**
```
Collection: privacy_consents
Filter: cookiePreferences.marketing == false
```

**Per vedere eventi di prenotazione:**
```
Collection: user_behaviors
Filter: eventType == booking_success
```

**Per vedere page views:**
```
Collection: user_behaviors
Filter: eventType == page_view
Order by: timestamp (descending)
```

### 4. Analytics Privacy (Funzioni Programmatiche)

Funzioni per calcolare statistiche:

```typescript
// Calcola analytics complete
const analytics = await calculatePrivacyAnalytics();

// Ottieni tutti i consensi
const consents = await getAllPrivacyConsents();

// Filtra consensi
const filtered = await getPrivacyConsentsFiltered({
  analyticsAccepted: true,
  marketingAccepted: false,
  limitCount: 50,
});

// Ottieni comportamenti
const behaviors = await getUserBehaviors({
  sessionId: 'session_123',
  userId: 'user_456',
  eventType: 'page_view',
  limitCount: 100,
});

// Statistiche comportamenti
const stats = await getBehaviorStatistics();
```

## 📊 Esempi di Query

### Query 1: Utenti che hanno accettato analytics ma non marketing

```typescript
const consents = await getAllPrivacyConsents();
const filtered = consents.filter(c => 
  c.cookiePreferences.analytics === true && 
  c.cookiePreferences.marketing === false
);
```

### Query 2: Comportamenti di una sessione specifica

```typescript
const behaviors = await getUserBehaviors({
  sessionId: 'session_xyz',
  limitCount: 1000,
});
```

### Query 3: Pagine più visitate negli ultimi 7 giorni

```typescript
const stats = await getBehaviorStatistics();
const topPages = stats.topPages; // Array ordinato per count
```

### Query 4: Tasso di conversione prenotazioni

```typescript
const behaviors = await getUserBehaviors({ limitCount: 10000 });
const attempts = behaviors.filter(b => b.eventType === 'booking_attempt').length;
const successes = behaviors.filter(b => b.eventType === 'booking_success').length;
const conversionRate = (successes / attempts) * 100;
```

## 🔄 Flusso Dati

### Scenario 1: Utente Guest Visita il Sito

1. **Prima visita:**
   - Sistema genera `sessionId` univoco
   - Salva in `localStorage`
   - Mostra banner cookie

2. **Utente accetta cookie:**
   - Salva preferenze in `localStorage`
   - Crea documento in `privacy_consents` con `sessionId`
   - Traccia evento `cookie_change` in `user_behaviors`

3. **Navigazione:**
   - Ogni page view → `trackPageView()`
   - Ogni click importante → `trackButtonClick()`
   - Ogni form → `trackFormSubmit()`

### Scenario 2: Utente Registrato

1. **Login:**
   - Sistema ottiene `userId` da Firebase Auth
   - Associa `userId` a `sessionId` esistente

2. **Aggiornamento consensi:**
   - Update documento `privacy_consents` con `userId`
   - Tutti i behavior successivi includono `userId`

3. **Prenotazione:**
   - `trackBookingAttempt()` → salva tentativo
   - `trackBookingSuccess()` → salva successo
   - Admin può vedere funnel completo

### Scenario 3: Admin Visualizza Analytics

1. **Carica dashboard:**
   - `calculatePrivacyAnalytics()` → statistiche aggregate
   - `getAllPrivacyConsents()` → lista completa
   - `getBehaviorStatistics()` → metriche comportamenti

2. **Filtra dati:**
   - Ricerca per email
   - Filtra per tipo cookie
   - Export CSV per analisi esterna

## 🛡️ Privacy e GDPR

### Conformità GDPR

✅ **Consenso esplicito:** Banner cookie richiede azione utente
✅ **Granularità:** Cookie separati per analytics/marketing
✅ **Revoca:** Utente può modificare preferenze in qualsiasi momento
✅ **Trasparenza:** Privacy policy dettagliata
✅ **Minimizzazione:** Solo dati necessari
✅ **Sicurezza:** Firestore Rules proteggono i dati
✅ **Diritto all'oblio:** Admin può cancellare dati utente
✅ **Portabilità:** Export CSV disponibile

### Dati Sensibili

**NON vengono tracciati:**
- Password
- Dati di pagamento
- Informazioni mediche
- Dati biometrici

**Vengono tracciati (con consenso):**
- Email (solo da form prenotazione)
- Preferenze cookie
- Comportamenti di navigazione
- Eventi di interazione

### Retention Policy

**Raccomandazioni:**
- `privacy_consents`: 24 mesi dalla creazione
- `user_behaviors`: 12 mesi dalla creazione
- Cancellazione automatica con Cloud Function schedulata

## 🚀 Deploy e Configurazione

### 1. Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### 2. Crea Indici Firestore (Opzionale)

Gli indici si creano automaticamente quando Firebase rileva query complesse.
Se necessario, vai su Firebase Console → Firestore → Indexes.

**Indici suggeriti per performance:**

**privacy_consents:**
- `createdAt` (DESC) - per ordinamento temporale
- `userId` (ASC) + `createdAt` (DESC) - per query utente specifico

**user_behaviors:**
- `timestamp` (DESC) - per eventi recenti
- `sessionId` (ASC) + `timestamp` (DESC) - per timeline sessione
- `eventType` (ASC) + `timestamp` (DESC) - per filtri per tipo

### 3. Verifica Funzionamento

1. **Testa cookie consent:**
   - Apri il sito in incognito
   - Accetta/rifiuta cookie
   - Verifica in Firebase Console → `privacy_consents`

2. **Testa tracking comportamenti:**
   - Naviga tra le pagine
   - Clicca bottoni
   - Verifica in Firebase Console → `user_behaviors`

3. **Verifica Security Rules:**
   - Prova a leggere `privacy_consents` senza essere admin (deve fallire)
   - Prova a creare un consent (deve funzionare)

## 📈 Metriche Chiave

### KPI Privacy

1. **Tasso di accettazione cookie analytics:** Target > 60%
2. **Tasso di accettazione cookie marketing:** Target > 40%
3. **Tasso di accettazione termini:** Target > 95%
4. **Tempo medio decisione cookie:** Target < 30 secondi

### KPI Comportamenti

1. **Bounce rate:** % utenti che lasciano dopo 1 page view
2. **Conversion rate:** % booking_success / booking_attempt
3. **Pagine per sessione:** Media page views per sessionId
4. **Durata sessione:** Tempo tra primo e ultimo evento

## 🔧 Manutenzione

### Pulizia Dati Vecchi

Crea Cloud Function schedulata:

```typescript
// functions/src/scheduled/cleanOldPrivacyData.ts
export const cleanOldPrivacyData = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 24); // 24 mesi fa
    
    // Elimina privacy_consents vecchi
    const oldConsents = await db.collection('privacy_consents')
      .where('createdAt', '<', cutoffDate)
      .get();
    
    const batch = db.batch();
    oldConsents.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    
    console.log(`Deleted ${oldConsents.size} old privacy consents`);
  });
```

### Monitoring

Imposta alert su Firebase Console per:
- Spike anomali in `user_behaviors` (possibile bot)
- Errori di scrittura su `privacy_consents`
- Letture eccessive da admin (possibile leak)

## 📞 Supporto

Per domande o problemi:
- Email: barbertagliocorto@gmail.com
- Documentazione Firebase: https://firebase.google.com/docs/firestore

---

**Versione:** 1.0  
**Ultimo aggiornamento:** Ottobre 2025  
**Autore:** Taglio Corto Development Team
