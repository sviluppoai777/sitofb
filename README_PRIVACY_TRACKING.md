# 🍪 Sistema Tracking Privacy - Taglio Corto

## ✅ Cosa è stato implementato

Sistema completo per tracciare nel database Firebase **tutte le scelte privacy degli utenti**:

### 📊 Dati Tracciati

#### 1. **Preferenze Cookie** (Collection: `privacy_consents`)
- ✅ Cookie necessari (sempre accettati)
- ✅ Cookie analytics (Google Analytics)
- ✅ Cookie marketing/profilazione
- ✅ Accettazione termini e condizioni
- ✅ Timestamp di ogni scelta
- ✅ Identificazione utente (guest o registrato)

#### 2. **Comportamenti Utente** (Collection: `user_behaviors`)
- ✅ Visualizzazioni pagine
- ✅ Click sui bottoni
- ✅ Invio form
- ✅ Tentativi di prenotazione
- ✅ Prenotazioni completate
- ✅ Prenotazioni cancellate
- ✅ Modifiche preferenze cookie

---

## 🗄️ Dove Vedere i Dati

### Firebase Console (Metodo Principale)

1. **Vai su:** https://console.firebase.google.com/
2. **Progetto:** `tagliocorto-21825`
3. **Menu:** Firestore Database
4. **Collection:** `privacy_consents` o `user_behaviors`

### Query Rapide

**Utenti che hanno accettato Analytics:**
```
Collection: privacy_consents
Filter: cookiePreferences.analytics == true
```

**Utenti che hanno rifiutato Marketing:**
```
Collection: privacy_consents
Filter: cookiePreferences.marketing == false
```

**Tutte le prenotazioni completate:**
```
Collection: user_behaviors
Filter: eventType == booking_success
```

**Visualizzazioni pagine recenti:**
```
Collection: user_behaviors
Filter: eventType == page_view
Order by: timestamp (descending)
```

---

## 📁 File Modificati/Creati

### File Creati
- ✅ `src/types/firestore.ts` - Interfacce TypeScript estese
- ✅ `src/lib/privacyTracking.ts` - Servizio tracking completo
- ✅ `PRIVACY_TRACKING_SYSTEM.md` - Documentazione tecnica completa
- ✅ `GUIDA_VISUALIZZAZIONE_DATABASE.md` - Guida pratica per vedere i dati
- ✅ `README_PRIVACY_TRACKING.md` - Questo file

### File Modificati
- ✅ `src/components/cookie/cookie-consent-context.tsx` - Salvataggio automatico nel database
- ✅ `firestore.rules` - Regole di sicurezza per nuove collection

---

## 🚀 Come Funziona

### Flusso Automatico

1. **Utente visita il sito**
   - Sistema genera `sessionId` univoco
   - Salva in `localStorage`

2. **Utente interagisce con banner cookie**
   - Accetta/rifiuta cookie
   - Dati salvati in `privacy_consents` collection
   - Evento tracciato in `user_behaviors`

3. **Utente naviga il sito**
   - Ogni azione importante viene tracciata
   - Eventi salvati in `user_behaviors`

4. **Admin visualizza dati**
   - Accede a Firebase Console
   - Vede tutti i consensi e comportamenti
   - Può filtrare, ordinare, esportare

### Esempio Pratico

**Scenario:** Utente guest visita il sito e prenota

```
1. Prima visita → sessionId generato
2. Banner cookie → Accetta Analytics, Rifiuta Marketing
   → Salvato in privacy_consents
3. Naviga a /services → Evento page_view salvato
4. Clicca "Prenota" → Evento button_click salvato
5. Compila form → Evento form_submit salvato
6. Conferma prenotazione → Evento booking_success salvato
```

**Risultato nel database:**
- 1 documento in `privacy_consents` con le sue scelte
- 5 documenti in `user_behaviors` con tutti gli eventi

---

## 🔐 Privacy e Sicurezza

### Conformità GDPR ✅

- ✅ Consenso esplicito richiesto
- ✅ Cookie granulari (analytics/marketing separati)
- ✅ Possibilità di revocare consenso
- ✅ Dati protetti da Firestore Security Rules
- ✅ Solo admin possono leggere i dati
- ✅ Diritto all'oblio implementabile

### Security Rules

```javascript
// Solo admin possono leggere
match /privacy_consents/{consentId} {
  allow create: if true;  // Chiunque può creare
  allow read, list: if isAdmin();  // Solo admin legge
}

match /user_behaviors/{behaviorId} {
  allow create: if true;  // Chiunque può creare
  allow read, list: if isAdmin();  // Solo admin legge
}
```

---

## 📊 Statistiche Disponibili

### Metriche Privacy
- Totale consensi raccolti
- % Accettazione cookie analytics
- % Accettazione cookie marketing
- % Accettazione termini e condizioni
- Distribuzione temporale consensi

### Metriche Comportamento
- Pagine più visitate
- Eventi più frequenti
- Tasso di conversione prenotazioni
- Bounce rate
- Tempo medio sul sito
- Funnel di prenotazione

---

## 🎯 Esempi di Analisi

### Domanda: "Quanti utenti hanno accettato i cookie analytics?"

**Risposta:**
1. Vai su Firebase Console
2. Collection: `privacy_consents`
3. Filter: `cookiePreferences.analytics == true`
4. Conta i documenti

### Domanda: "Qual è il tasso di conversione delle prenotazioni?"

**Risposta:**
1. Collection: `user_behaviors`
2. Conta `eventType == booking_attempt` = **A**
3. Conta `eventType == booking_success` = **B**
4. Calcola: `(B / A) * 100` = **Tasso %**

### Domanda: "Quali pagine visitano di più gli utenti?"

**Risposta:**
1. Collection: `user_behaviors`
2. Filter: `eventType == page_view`
3. Guarda campo `pagePath`
4. Conta manualmente o esporta

---

## 🛠️ Deploy

### 1. Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### 2. Verifica Funzionamento

```bash
# Apri il sito in incognito
# Accetta/rifiuta cookie
# Vai su Firebase Console
# Verifica che i dati siano salvati in privacy_consents
```

### 3. Test Completo

- ✅ Banner cookie appare
- ✅ Scelte salvate in `privacy_consents`
- ✅ Navigazione tracciata in `user_behaviors`
- ✅ Admin può vedere dati in Firebase Console
- ✅ Utenti non-admin NON possono leggere dati

---

## 📖 Documentazione Completa

- **Guida Tecnica:** `PRIVACY_TRACKING_SYSTEM.md`
- **Guida Pratica:** `GUIDA_VISUALIZZAZIONE_DATABASE.md`
- **Questo README:** Panoramica rapida

---

## ✨ Vantaggi

### Per il Business
- 📊 Visibilità completa sulle scelte privacy degli utenti
- 📈 Analisi comportamento utenti per ottimizzare conversioni
- 🎯 Dati per decisioni marketing data-driven
- ✅ Conformità GDPR garantita

### Per gli Utenti
- 🔒 Privacy rispettata
- ✅ Controllo completo sui cookie
- 📝 Trasparenza totale
- 🚫 Possibilità di revocare consenso

### Per gli Sviluppatori
- 🛠️ Sistema modulare e estendibile
- 📚 Documentazione completa
- 🔐 Security by design
- 🚀 Facile da mantenere

---

## 🆘 Supporto

**Domande frequenti:**

**Q: Come vedo chi ha accettato i cookie marketing?**  
A: Firebase Console → `privacy_consents` → Filter: `cookiePreferences.marketing == true`

**Q: Come esporto i dati?**  
A: Vedi `GUIDA_VISUALIZZAZIONE_DATABASE.md` sezione "Esportare Dati"

**Q: Come cancello i dati di un utente?**  
A: Vedi `PRIVACY_TRACKING_SYSTEM.md` sezione "Diritto all'oblio"

**Q: I dati sono sicuri?**  
A: Sì, protetti da Firestore Security Rules. Solo admin possono leggerli.

---

**Versione:** 1.0  
**Data:** Ottobre 2025  
**Stato:** ✅ Implementato e Funzionante
