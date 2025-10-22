# Debug QR Scan - Guida per l'App Mobile

## Formato QR Code

Il QR code generato contiene un JSON con questa struttura:

```json
{
  "token": "abc123...",
  "type": "loyalty_checkin",
  "appointmentId": "xyz789..."
}
```

## API Endpoint

**POST** `/api/loyalty/qr-scan`

### Request Body Richiesto

```json
{
  "token": "abc123...",  // Dal QR code
  "userId": "user123..."  // ID dell'utente loggato nell'app
}
```

### Possibili Errori

1. **"Token QR mancante"** (400)
   - Il QR code non è stato letto correttamente
   - Verifica che il QR scanner stia estraendo il campo `token` dal JSON

2. **"Utente non autenticato"** (400)
   - L'app non sta inviando il `userId`
   - Verifica che l'utente sia loggato e che il suo ID venga incluso nella richiesta

3. **"QR non valido"** (400)
   - Il QR è scaduto (3 minuti di validità)
   - Il token non esiste nel database

4. **"QR già utilizzato"** (400)
   - Il QR è già stato scansionato in precedenza

5. **"QR non valido per questo utente"** (403)
   - Il QR appartiene a un altro utente
   - Verifica che il `userId` inviato corrisponda all'utente dell'appuntamento

## Come Testare

1. **Genera un QR** dalla dashboard admin
2. **Scansiona con l'app** e controlla la console del browser/app
3. **Verifica la richiesta** che viene inviata all'API:
   - Deve contenere sia `token` che `userId`
   - Il `userId` deve corrispondere all'utente dell'appuntamento

## Esempio di Chiamata Corretta

```javascript
// 1. Scansiona il QR e ottieni il JSON
const qrData = JSON.parse(scannedQRCode);

// 2. Ottieni l'ID dell'utente loggato
const userId = auth.currentUser.uid;

// 3. Invia la richiesta
const response = await fetch('/api/loyalty/qr-scan', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    token: qrData.token,
    userId: userId
  })
});

const result = await response.json();

if (result.success) {
  // Mostra successo
  console.log('Punti totali:', result.totalPoints);
  console.log('Tier:', result.tier);
} else {
  // Mostra errore
  console.error('Errore:', result.error);
  console.error('Dettagli:', result.details);
}
```

## Checklist Debug

- [ ] L'app sta leggendo correttamente il QR code?
- [ ] Il QR contiene un JSON valido?
- [ ] Il campo `token` viene estratto dal JSON?
- [ ] L'utente è loggato nell'app?
- [ ] Il `userId` viene incluso nella richiesta?
- [ ] Il `userId` corrisponde all'utente dell'appuntamento?
- [ ] Il QR non è scaduto (< 3 minuti)?
- [ ] Il QR non è già stato usato?

## Log da Controllare

Controlla i log della console per questi messaggi:

```
QR Scan request body: { token: '...', userId: '...' }
Scanning QR with token: ... for user: ...
QR Session exists: true
QR Session data: { ... }
Checking user match: { requestUserId: '...', qrUserId: '...' }
All checks passed, processing transaction...
Transaction completed successfully: { newPoints: X, tier: '...' }
```

Se vedi errori prima di "All checks passed", quello è il problema da risolvere.
