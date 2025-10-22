# Indici Firestore Necessari

## Indice per Pagina QR Loyalty

La pagina QR usa un listener real-time che richiede un indice composito:

### Collection: `bookings`

**Campi:**
- `appointmentDate` (Ascending)
- `status` (Ascending)

**Query utilizzata:**
```javascript
query(
  collection(db, 'bookings'),
  where('appointmentDate', '==', today),
  where('status', '==', 'completed')
)
```

### Come Creare l'Indice

Se Firestore mostra un errore come:
```
The query requires an index. You can create it here: https://console.firebase.google.com/...
```

1. Clicca sul link nell'errore della console
2. Oppure vai manualmente su Firebase Console
3. Firestore Database → Indexes
4. Crea un nuovo indice composito:
   - Collection: `bookings`
   - Campo 1: `appointmentDate` (Ascending)
   - Campo 2: `status` (Ascending)

### Alternativa: firestore.indexes.json

Puoi anche definire l'indice nel file `firestore.indexes.json`:

```json
{
  "indexes": [
    {
      "collectionGroup": "bookings",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "appointmentDate",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "status",
          "order": "ASCENDING"
        }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Poi esegui:
```bash
firebase deploy --only firestore:indexes
```

## Vantaggi del Real-Time Listener

✅ **Aggiornamento Immediato**: Appena un appuntamento viene completato, appare nella lista
✅ **Nessun Polling**: Non serve ricaricare la pagina ogni 30 minuti
✅ **Efficiente**: Firestore invia solo i cambiamenti, non tutti i dati
✅ **Sempre Sincronizzato**: La lista è sempre aggiornata in tempo reale
