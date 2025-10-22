# 🧪 Test Privacy Tracking System

## Checklist Completa per Verificare il Funzionamento

### ✅ Pre-requisiti

- [ ] Firebase progetto `tagliocorto-21825` configurato
- [ ] Firestore Rules deployate
- [ ] Sito in esecuzione (dev o production)
- [ ] Accesso a Firebase Console

---

## 🧪 Test 1: Cookie Consent - Accetta Tutto

### Passi
1. Apri il sito in **modalità incognito**
2. Dovresti vedere il banner cookie
3. Clicca **"Accetta tutti"**
4. Il banner dovrebbe scomparire

### Verifica Database
1. Vai su Firebase Console → Firestore
2. Apri collection `privacy_consents`
3. Dovresti vedere un nuovo documento con:
   - `sessionId`: stringa univoca
   - `cookiePreferences.necessary`: `true`
   - `cookiePreferences.analytics`: `true`
   - `cookiePreferences.marketing`: `true`
   - `cookieConsentDate`: timestamp recente
   - `createdAt`: timestamp recente

### Verifica Comportamenti
1. Apri collection `user_behaviors`
2. Dovresti vedere un evento:
   - `eventType`: `cookie_change`
   - `eventName`: `cookie_preferences_updated`
   - `sessionId`: stesso del consent
   - `timestamp`: recente

**Risultato atteso:** ✅ Dati salvati correttamente

---

## 🧪 Test 2: Cookie Consent - Rifiuta Tutto

### Passi
1. Apri il sito in **nuova finestra incognito**
2. Banner cookie appare
3. Clicca **"Rifiuta" o "Solo necessari"**
4. Banner scompare

### Verifica Database
1. Firebase Console → `privacy_consents`
2. Nuovo documento con:
   - `cookiePreferences.analytics`: `false`
   - `cookiePreferences.marketing`: `false`
   - `cookiePreferences.necessary`: `true`

**Risultato atteso:** ✅ Preferenze salvate correttamente

---

## 🧪 Test 3: Cookie Consent - Personalizza

### Passi
1. Nuova finestra incognito
2. Banner cookie
3. Clicca **"Personalizza" o "Impostazioni"**
4. Seleziona:
   - ✅ Analytics: ON
   - ❌ Marketing: OFF
5. Salva

### Verifica Database
1. `privacy_consents` → nuovo documento
2. Verifica:
   - `analytics`: `true`
   - `marketing`: `false`

**Risultato atteso:** ✅ Scelte personalizzate salvate

---

## 🧪 Test 4: Tracking Page View

### Passi
1. Con il sito aperto, naviga tra le pagine:
   - Homepage `/`
   - Servizi `/services`
   - Chi siamo `/team`
   - Prenota `/book`

### Verifica Database
1. `user_behaviors` collection
2. Dovresti vedere 4+ eventi:
   - `eventType`: `page_view`
   - `eventName`: `view_/`, `view_/services`, ecc.
   - `pagePath`: `/`, `/services`, `/team`, `/book`
   - Tutti con lo stesso `sessionId`

**Risultato atteso:** ✅ Ogni page view tracciata

---

## 🧪 Test 5: Tracking Button Click

### Passi
1. Sulla homepage, clicca bottone **"Prenota Ora"**
2. Clicca altri bottoni importanti

### Verifica Database
1. `user_behaviors` collection
2. Cerca eventi:
   - `eventType`: `button_click`
   - `eventName`: contiene nome del bottone
   - `eventData.button`: nome del bottone

**Risultato atteso:** ✅ Click tracciati

---

## 🧪 Test 6: Tracking Form Submit

### Passi
1. Vai alla pagina di prenotazione
2. Compila il form
3. Invia (anche se non completi la prenotazione)

### Verifica Database
1. `user_behaviors` collection
2. Cerca evento:
   - `eventType`: `form_submit`
   - `eventName`: `submit_booking_form` (o simile)
   - `eventData`: contiene dati del form

**Risultato atteso:** ✅ Invio form tracciato

---

## 🧪 Test 7: Tracking Booking Success

### Passi
1. Completa una prenotazione dall'inizio alla fine
2. Conferma la prenotazione

### Verifica Database
1. `user_behaviors` collection
2. Dovresti vedere sequenza:
   - `booking_attempt` → tentativo
   - `booking_success` → successo
3. Verifica `eventData.bookingId` presente

**Risultato atteso:** ✅ Funnel prenotazione completo tracciato

---

## 🧪 Test 8: Utente Registrato

### Passi
1. Fai login con un account utente
2. Accetta cookie
3. Naviga il sito
4. Fai una prenotazione

### Verifica Database
1. `privacy_consents` → documento con:
   - `userId`: UID Firebase dell'utente
   - `sessionId`: presente
2. `user_behaviors` → eventi con:
   - `userId`: UID Firebase
   - `sessionId`: stesso del consent

**Risultato atteso:** ✅ UserId associato correttamente

---

## 🧪 Test 9: Modifica Preferenze Cookie

### Passi
1. Con cookie già accettati
2. Apri impostazioni cookie (footer o link)
3. Modifica preferenze (es. disattiva Marketing)
4. Salva

### Verifica Database
1. `privacy_consents` → documento aggiornato:
   - `updatedAt`: timestamp recente
   - Preferenze modificate
2. `user_behaviors` → nuovo evento:
   - `eventType`: `cookie_change`

**Risultato atteso:** ✅ Modifiche salvate

---

## 🧪 Test 10: Security Rules

### Test A: Lettura senza autenticazione (deve fallire)
```javascript
// Apri console browser (F12)
// Prova a leggere privacy_consents
import { collection, getDocs } from 'firebase/firestore';
import { db } from './lib/firebase';

const snapshot = await getDocs(collection(db, 'privacy_consents'));
// DEVE DARE ERRORE: "Missing or insufficient permissions"
```

### Test B: Scrittura consent (deve funzionare)
```javascript
// Questo dovrebbe funzionare (già implementato nel sistema)
// Il banner cookie crea documenti senza problemi
```

### Test C: Lettura come admin (deve funzionare)
1. Login come admin
2. Vai su Firebase Console
3. Apri `privacy_consents`
4. Dovresti vedere tutti i documenti

**Risultato atteso:** ✅ Security rules funzionanti

---

## 🧪 Test 11: Session Persistence

### Passi
1. Apri sito, accetta cookie
2. Chiudi tab
3. Riapri sito (stessa sessione browser)
4. Banner NON dovrebbe apparire

### Verifica
1. Apri DevTools → Application → Local Storage
2. Cerca chiave `tc_session_id`
3. Valore dovrebbe essere presente
4. Cerca chiave `tc_cookie_consent_v1`
5. Preferenze salvate

**Risultato atteso:** ✅ Sessione persistente

---

## 🧪 Test 12: Multiple Sessions

### Passi
1. Finestra 1: Accetta tutto
2. Finestra 2 (incognito): Rifiuta tutto
3. Finestra 3 (altro browser): Personalizza

### Verifica Database
1. `privacy_consents` → 3 documenti diversi
2. Ogni documento con `sessionId` univoco
3. Preferenze diverse per ogni sessione

**Risultato atteso:** ✅ Sessioni indipendenti

---

## 📊 Verifica Finale: Dashboard Firebase

### Checklist Completa

Vai su Firebase Console e verifica:

**Collection: privacy_consents**
- [ ] Documenti presenti
- [ ] Campi corretti (sessionId, cookiePreferences, ecc.)
- [ ] Timestamp validi
- [ ] Filtri funzionanti

**Collection: user_behaviors**
- [ ] Eventi presenti
- [ ] Tipi evento corretti (page_view, button_click, ecc.)
- [ ] SessionId collegati ai consent
- [ ] Timestamp in ordine cronologico

**Filtri Test:**
- [ ] Filter: `cookiePreferences.analytics == true` → risultati
- [ ] Filter: `eventType == page_view` → risultati
- [ ] Order by: `timestamp desc` → ordine corretto

---

## 🐛 Troubleshooting

### Problema: Nessun dato in privacy_consents

**Possibili cause:**
- Firestore Rules non deployate
- Banner cookie non appare
- Errori JavaScript in console

**Soluzione:**
```bash
# Deploy rules
firebase deploy --only firestore:rules

# Verifica console browser per errori
# F12 → Console → cerca errori
```

### Problema: Dati non aggiornati

**Soluzione:**
- Refresh Firebase Console
- Verifica timestamp
- Controlla se ci sono errori di rete

### Problema: Security Rules bloccano scrittura

**Soluzione:**
- Verifica che le rules permettano `create: if true`
- Controlla che il documento abbia tutti i campi richiesti

---

## ✅ Checklist Finale

Dopo aver completato tutti i test:

- [ ] Cookie consent salvato correttamente
- [ ] Preferenze personalizzate funzionanti
- [ ] Page views tracciati
- [ ] Button clicks tracciati
- [ ] Form submits tracciati
- [ ] Booking funnel completo
- [ ] UserId associato per utenti registrati
- [ ] Security rules funzionanti
- [ ] Session persistence attiva
- [ ] Multiple sessions indipendenti
- [ ] Dati visibili in Firebase Console
- [ ] Filtri e query funzionanti

**Se tutti i test passano: 🎉 Sistema funzionante al 100%!**

---

## 📞 Supporto

Se qualche test fallisce:
1. Controlla console browser (F12) per errori
2. Verifica Firestore Rules deployate
3. Controlla Firebase Console per errori
4. Leggi `PRIVACY_TRACKING_SYSTEM.md` per dettagli tecnici

---

**Versione Test:** 1.0  
**Data:** Ottobre 2025
