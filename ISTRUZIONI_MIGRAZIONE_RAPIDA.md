# 🚀 Migrazione Rapida - 3 Step

## Step 1: Deploy Rules Temporanee ✅ FATTO

Le rules sono già state modificate in `firestore.rules`:

```javascript
match /bookings/{bookingId} {
  // ⚠️ TEMPORANEO: Permetti tutto per migrazione
  allow read, write: if true;
}
```

**Ora deploya:**

```bash
firebase deploy --only firestore:rules
```

---

## Step 2: Esegui Migrazione

```bash
npm run migrate:bookings
```

**Output atteso:**
```
🚀 Inizio migrazione prenotazioni esistenti...
📊 Trovate X prenotazioni totali
✅ X prenotazioni da migrare
...
🎉 Migrazione completata!
```

---

## Step 3: Ripristina Rules Originali

Dopo la migrazione, ripristina le rules di sicurezza:

### Modifica `firestore.rules`:

```javascript
// --- Prenotazioni (Bookings) ---
match /bookings/{bookingId} {
  // Chiunque può creare una prenotazione
  allow create: if true;
  // Lettura e modifica solo al proprietario o admin
  allow read, update: if isOwner(resource.data.userId) || isAdmin();
  // Cancellazione solo al proprietario o admin
  allow delete: if isOwner(resource.data.userId) || isAdmin();
  // List solo per admin
  allow list: if isAdmin();
}
```

### Deploy rules finali:

```bash
firebase deploy --only firestore:rules
```

---

## ✅ Checklist

- [ ] Step 1: Deploy rules temporanee
- [ ] Step 2: Esegui migrazione (`npm run migrate:bookings`)
- [ ] Step 3: Ripristina rules originali
- [ ] Step 4: Deploy rules finali
- [ ] Verifica in Firebase Console

---

## 🔄 Ripristino Automatico Rules

Dopo la migrazione, usa questo comando per ripristinare:

```bash
# Rimuovi le righe temporanee da firestore.rules
# Poi:
firebase deploy --only firestore:rules
```

---

**IMPORTANTE:** Non dimenticare di ripristinare le rules dopo la migrazione! ⚠️
