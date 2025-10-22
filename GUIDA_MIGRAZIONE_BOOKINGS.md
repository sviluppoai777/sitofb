# 🔄 Guida Migrazione Prenotazioni Esistenti

## 🎯 Obiettivo

Aggiornare tutte le prenotazioni esistenti nel database per supportare il sistema multi-slot.

---

## ⚠️ Cosa Fa lo Script

Lo script di migrazione:

1. **Trova prenotazioni esistenti** senza campi multi-slot (`isPrimary`, `isPlaceholder`)
2. **Aggiorna ogni prenotazione** aggiungendo:
   - `isPrimary: true`
   - `isPlaceholder: false`
   - `startTime: appointmentTime`
   - `slotIndex: 0`
3. **Crea documenti placeholder** per servizi che durano più di 30 minuti
4. **Collega placeholder** alla prenotazione originale

---

## 📊 Esempio Migrazione

### Prima della Migrazione

```javascript
// Database: 1 documento
bookings/abc123
  ├── appointmentDate: "2026-01-15"
  ├── appointmentTime: "17:00"
  ├── serviceName: "Combo Taglio + Barba"
  ├── serviceDuration: 50
  └── userName: "Mario Rossi"
```

### Dopo la Migrazione

```javascript
// Database: 2 documenti

// Documento 1 - AGGIORNATO
bookings/abc123
  ├── appointmentDate: "2026-01-15"
  ├── appointmentTime: "17:00"
  ├── startTime: "17:00"          // ✅ NUOVO
  ├── isPrimary: true             // ✅ NUOVO
  ├── isPlaceholder: false        // ✅ NUOVO
  ├── slotIndex: 0                // ✅ NUOVO
  ├── serviceName: "Combo Taglio + Barba"
  ├── serviceDuration: 50
  └── userName: "Mario Rossi"

// Documento 2 - CREATO
bookings/xyz789
  ├── appointmentDate: "2026-01-15"
  ├── appointmentTime: "17:30"    // ✅ Slot successivo
  ├── startTime: "17:00"          // ✅ Link allo slot primario
  ├── isPrimary: false            // ✅ NUOVO
  ├── isPlaceholder: true         // ✅ NUOVO
  ├── linkedToUserId: "mario@email.com"  // ✅ Link utente reale
  ├── linkedToSlot: "17:00"       // ✅ Link slot primario
  ├── slotIndex: 1                // ✅ NUOVO
  ├── userId: "SYSTEM_BLOCKED_SLOT"
  ├── userName: "Slot Occupato"
  └── serviceDuration: 50
```

---

## 🚀 Come Eseguire la Migrazione

### Step 1: Backup Database (IMPORTANTE!)

Prima di eseguire la migrazione, fai un backup del database:

```bash
# Firebase Console
1. Vai su Firestore Database
2. Esporta i dati (Settings → Import/Export)
3. Salva il backup in un posto sicuro
```

### Step 2: Esegui lo Script

```bash
npm run migrate:bookings
```

### Step 3: Verifica Output

Lo script mostrerà:

```
🚀 Inizio migrazione prenotazioni esistenti...

📊 Trovate 45 prenotazioni totali
✅ 45 prenotazioni da migrare

📝 Aggiornato: Mario Rossi - 2026-01-15 17:00 (Combo Taglio + Barba)
  ➕ Placeholder creato: 17:30 (slot 1)

📝 Aggiornato: Luigi Verdi - 2026-01-16 10:00 (Taglio Capelli)

📝 Aggiornato: Anna Bianchi - 2026-01-17 14:00 (Combo Taglio + Barba)
  ➕ Placeholder creato: 14:30 (slot 1)

✅ Batch 1 completato (90 operazioni)

🎉 Migrazione completata!
📊 Statistiche:
   - Prenotazioni aggiornate: 45
   - Placeholder creati: 23
   - Totale operazioni: 68

✨ Script completato con successo!
```

### Step 4: Verifica in Firebase Console

1. Vai su Firestore Database → `bookings`
2. Cerca una prenotazione Combo
3. Verifica che abbia `isPrimary: true`
4. Cerca il placeholder corrispondente (stesso `appointmentDate`, `appointmentTime` +30 min)
5. Verifica che il placeholder abbia:
   - `isPlaceholder: true`
   - `userId: "SYSTEM_BLOCKED_SLOT"`
   - `linkedToSlot: "17:00"` (slot primario)

---

## 🔍 Cosa Controlla lo Script

### Servizi che Creano Placeholder

Lo script crea placeholder SOLO per servizi con durata > 30 minuti:

- ✅ **Combo Taglio + Barba** (50 min) → 1 placeholder
- ✅ **Servizio 60 min** → 1 placeholder
- ✅ **Servizio 90 min** → 2 placeholder
- ❌ **Taglio Capelli** (30 min) → Nessun placeholder
- ❌ **Modellatura Barba** (20 min) → Nessun placeholder

### Prevenzione Duplicati

Lo script verifica che non esistano già placeholder per lo stesso slot prima di crearli.

---

## ⚠️ Casi Speciali

### Caso 1: Prenotazioni Già Migrate

Se esegui lo script due volte, non crea duplicati:

```
📊 Trovate 45 prenotazioni totali
✅ 0 prenotazioni da migrare

✨ Nessuna prenotazione da migrare. Tutto aggiornato!
```

### Caso 2: Prenotazioni Sovrapposte Esistenti

Se ci sono prenotazioni sovrapposte (es. 17:00 Combo + 17:30 Taglio), lo script:
- Aggiorna entrambe con `isPrimary: true`
- NON crea placeholder se esiste già una prenotazione reale

**Nota:** Dovrai risolvere manualmente le sovrapposizioni esistenti.

### Caso 3: Servizi Senza Durata

Se `serviceDuration` è `undefined` o `null`, lo script assume 30 minuti (nessun placeholder).

---

## 🧪 Test Dopo Migrazione

### Test 1: Visualizzazione Slot

1. Vai su `/book`
2. Seleziona barbiere e servizio Combo
3. Seleziona una data con prenotazioni migrate
4. **Verifica:** Gli slot occupati da Combo mostrano sia 17:00 che 17:30 disabilitati

### Test 2: Nuova Prenotazione

1. Prenota una nuova Combo alle 18:00
2. **Verifica:** Crea 2 documenti (primario + placeholder)
3. **Verifica:** Slot 18:00 e 18:30 sono entrambi occupati

### Test 3: Admin Dashboard

1. Vai su `/admin`
2. **Verifica:** Vedi solo prenotazioni primarie (non placeholder)
3. **Verifica:** Durata corretta per ogni prenotazione

---

## 🔧 Troubleshooting

### Errore: "Permission denied"

**Causa:** Firestore Rules bloccano lo script

**Soluzione:**
```bash
# Temporaneamente, aggiungi regola admin in firestore.rules
match /bookings/{bookingId} {
  allow write: if true; // ⚠️ SOLO PER MIGRAZIONE
}

# Deploy rules
firebase deploy --only firestore:rules

# Esegui migrazione
npm run migrate:bookings

# Ripristina rules originali
# Rimuovi la regola temporanea e re-deploy
```

### Errore: "Batch too large"

**Causa:** Troppe operazioni in un batch (>500)

**Soluzione:** Lo script già gestisce batch da 500 operazioni. Se l'errore persiste, riduci `BATCH_SIZE` nello script.

### Errore: "Module not found"

**Causa:** Import Firebase non trovato

**Soluzione:**
```bash
# Verifica che tsx sia installato
npm install -D tsx

# Verifica che Firebase sia configurato
# Controlla src/lib/firebase.ts
```

---

## 📋 Checklist Post-Migrazione

- [ ] Backup database completato
- [ ] Script eseguito con successo
- [ ] Nessun errore nell'output
- [ ] Verificato in Firebase Console:
  - [ ] Prenotazioni hanno `isPrimary: true`
  - [ ] Placeholder creati per servizi 60+ min
  - [ ] Placeholder hanno `userId: "SYSTEM_BLOCKED_SLOT"`
- [ ] Test visualizzazione slot completato
- [ ] Test nuova prenotazione completato
- [ ] Admin dashboard mostra solo primarie

---

## 🔄 Rollback (Se Necessario)

Se qualcosa va storto:

1. **Ripristina backup:**
   ```bash
   # Firebase Console
   # Settings → Import/Export → Import
   # Seleziona il backup salvato
   ```

2. **Elimina placeholder creati:**
   ```typescript
   // Script di rollback (se necessario)
   const placeholders = await getDocs(
     query(
       collection(db, 'bookings'),
       where('isPlaceholder', '==', true)
     )
   );
   
   const batch = writeBatch(db);
   placeholders.docs.forEach(doc => batch.delete(doc.ref));
   await batch.commit();
   ```

---

## 📞 Supporto

**File Script:** `src/scripts/migrate-existing-bookings.ts`

**Comando:** `npm run migrate:bookings`

**Log:** Lo script stampa tutto su console, copia l'output se hai problemi

---

**Versione:** 1.0  
**Data:** 15 Ottobre 2025  
**Stato:** ✅ Pronto per Esecuzione
