# 🧪 Test Sistema Users Consents

## ✅ Modifiche Completate

### File Modificati:
1. **`src/components/booking/booking-form.tsx`**
   - ✅ Import `saveUserConsent` aggiunto
   - ✅ Salvataggio consensi in `onSuccess` della mutation
   - ✅ Consensi presi dal form (marketingConsent, profilingConsent)

2. **`src/lib/usersConsents.ts`**
   - ✅ Funzioni helper create

3. **`src/types/firestore.ts`**
   - ✅ Interfaccia `UserConsent` definita

4. **`firestore.rules`**
   - ✅ Regole per `users_consents` aggiunte

---

## 🚀 Come Testare

### Step 1: Riavvia il server

```bash
# Ferma il server (Ctrl+C)
npm run dev
```

### Step 2: Apri il browser

```
http://localhost:3001/book
```

### Step 3: Compila il form

1. **Barbiere:** Seleziona un barbiere
2. **Servizio:** Seleziona un servizio
3. **Data:** Seleziona una data
4. **Ora:** Seleziona un orario
5. **Nome:** Mario Rossi
6. **Email:** mario.rossi@esempio.com
7. **Telefono:** +39 333 1234567
8. **Consensi:**
   - ☐ Consenso marketing (opzionale)
   - ☐ Consenso profilazione (opzionale)
   - ☑ Privacy Policy (obbligatorio)

### Step 4: Conferma prenotazione

Clicca "Conferma Prenotazione"

### Step 5: Verifica Console Browser

Apri la Console del Browser (F12) e cerca:

```
✅ Consensi salvati in users_consents per booking: [bookingId]
```

Se vedi questo messaggio, il salvataggio è andato a buon fine!

### Step 6: Verifica Firebase Console

1. Vai su https://console.firebase.google.com/
2. Progetto: tagliocorto-21825
3. Firestore Database
4. Cerca la collection: **`users_consents`** ✅

Dovresti vedere un documento con:

```javascript
{
  id: "auto-generated",
  userName: "Mario Rossi",
  userEmail: "mario.rossi@esempio.com",
  userPhone: "+39 333 1234567",
  marketingConsent: false,
  profilingConsent: false,
  privacyPolicyAccepted: true,
  termsAccepted: true,
  bookingId: "booking_xyz789",
  privacyPolicyVersion: "v1.0",
  termsVersion: "v1.0",
  consentDate: Timestamp,
  userAgent: "Mozilla/5.0...",
  source: "web",
  createdAt: Timestamp
}
```

---

## 🔍 Debug

### Problema: Collection non appare

**Soluzione:**
- La collection appare SOLO dopo la prima scrittura
- Aspetta 5-10 secondi
- Ricarica la pagina Firebase Console

### Problema: Errore in console

**Errore: "Missing or insufficient permissions"**
```bash
# Deploy le Firestore Rules
firebase deploy --only firestore:rules
```

**Errore: "saveUserConsent is not a function"**
```bash
# Riavvia il server
npm run dev
```

**Errore: "Cannot read property 'marketingConsent' of undefined"**
- Assicurati di aver selezionato i checkbox nel form
- I valori di default sono `false` se non selezionati

---

## 📊 Flusso Completo

```
1. Utente compila form
   ↓
2. Clicca "Conferma Prenotazione"
   ↓
3. addBooking() crea prenotazione → ritorna bookingId
   ↓
4. onSuccess() viene chiamato con bookingId
   ↓
5. saveUserConsent() salva in users_consents
   ↓
6. Console log: "✅ Consensi salvati..."
   ↓
7. Invio email conferma
   ↓
8. Toast: "Prenotazione Confermata!"
```

---

## ✅ Checklist Verifica

- [ ] Server riavviato
- [ ] Form compilato completamente
- [ ] Prenotazione confermata
- [ ] Console log: "✅ Consensi salvati..."
- [ ] Firebase Console: collection `users_consents` creata
- [ ] Documento con dati completi presente
- [ ] bookingId collegato alla prenotazione

---

## 🎯 Risultato Atteso

Dopo la prima prenotazione, in Firebase Console dovresti vedere:

**Collection: `users_consents`** (NUOVA!)

Con un documento contenente tutti i dati dell'utente e i suoi consensi.

---

## 📞 Se Non Funziona

1. **Apri Console Browser (F12)**
2. **Cerca errori rossi**
3. **Copia l'errore e dimmi cosa dice**

Possibili errori:
- ❌ Firestore Rules non deployate
- ❌ Server non riavviato
- ❌ Errore di rete
- ❌ Errore TypeScript (ma non dovrebbe bloccare)

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Stato:** ✅ Pronto per Test
