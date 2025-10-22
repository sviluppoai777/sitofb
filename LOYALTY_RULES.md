# Regole Sistema Punti Fedeltà

## Nuove Regole (Aggiornate)

### ✅ Come Funziona

1. **Appuntamento Confermato**
   - L'appuntamento deve essere confermato (status: `confirmed`)
   - **NESSUN punto viene assegnato automaticamente**
   - Gli appuntamenti appaiono nella lista QR **solo se confirmed**

2. **Generazione QR**
   - Il barbiere genera un QR code dalla dashboard admin
   - Il QR può essere generato **solo per appuntamenti confirmed**
   - Il QR è valido per **1 minuto** e si chiude automaticamente
   - Il QR contiene: `token`, `type: 'loyalty_checkin'`, `appointmentId`

3. **Scansione QR**
   - L'utente scansiona il QR con l'app mobile
   - L'app invia: `token` (dal QR) + `userId` (dell'utente loggato)
   - **Solo ora** viene assegnato 1 punto fedeltà
   - Il campo `loyaltyPointClaimed` viene impostato a `true`
   - **L'appuntamento scompare dalla lista QR**

4. **Completamento Servizio**
   - Se l'appuntamento viene completato (status → `completed`)
   - **L'appuntamento scompare dalla lista QR**
   - Anche senza scansione QR, non appare più

5. **Nessuna Scansione = Nessun Punto**
   - Se l'utente non scansiona il QR entro 1 minuto, il QR si chiude
   - **Nessun punto viene assegnato**
   - L'appuntamento rimane nella lista fino a completamento

## Flusso Tecnico

```
┌─────────────────────────────────────────────────────────────┐
│ 1. APPUNTAMENTO CONFERMATO                                  │
│    Appuntamento confermato (status: confirmed/completed)    │
│    → loyaltyPointClaimed: false (o undefined)               │
│    → NESSUN PUNTO ASSEGNATO                                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. GENERAZIONE QR                                           │
│    Admin Dashboard → Pagina QR → Click su nome cliente     │
│    API: POST /api/loyalty/qr-generate                       │
│    → Verifica: status !== 'cancelled' && !== 'pending'     │
│    → Verifica: !loyaltyPointClaimed                         │
│    → Verifica: userId presente                              │
│    → Crea sessione QR (valida 1 minuto)                     │
│    → Mostra QR code                                         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. SCANSIONE QR (entro 1 minuto)                            │
│    App Mobile → Scanner QR → Legge token                    │
│    API: POST /api/loyalty/qr-scan                           │
│    Body: { token: "...", userId: "..." }                   │
│    → Verifica: QR non scaduto                               │
│    → Verifica: QR non già usato                             │
│    → Verifica: userId corrisponde                           │
│    → ASSEGNA 1 PUNTO FEDELTÀ                                │
│    → Marca: loyaltyPointClaimed = true                      │
│    → Aggiorna: loyaltyPoints collection                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. FEEDBACK REAL-TIME                                       │
│    Dashboard Admin → Listener Firestore                     │
│    → Rileva: qrSession.used = true                          │
│    → Mostra: Animazione faccina felice ✅                   │
│    → Torna: Lista nomi (dopo 3 secondi)                     │
└─────────────────────────────────────────────────────────────┘
```

## Casi Limite

### ❌ Caso 1: QR Si Chiude
- QR generato ma non scansionato entro 1 minuto
- Risultato: **Nessun punto assegnato**
- Soluzione: Generare un nuovo QR

### ❌ Caso 2: Utente Sbagliato
- QR scansionato da un utente diverso
- Risultato: Errore "QR non valido per questo utente"
- Soluzione: L'utente corretto deve scansionare il QR

### ❌ Caso 3: QR Già Usato
- QR scansionato due volte
- Risultato: Errore "QR già utilizzato"
- Punto già assegnato alla prima scansione

### ❌ Caso 4: Appuntamento Cancellato o Pending
- Tentativo di generare QR per appuntamento cancellato o in attesa
- Risultato: Errore "Appuntamento cancellato" o "Appuntamento in attesa"
- Soluzione: L'appuntamento deve essere confermato

## File Modificati

1. **`/api/loyalty/qr-generate/route.ts`**
   - Permette QR per status = 'confirmed' o 'completed'
   - Blocca solo 'cancelled' e 'pending'

2. **`/api/loyalty/qr-scan/route.ts`**
   - Assegna punti solo quando QR viene scansionato
   - Messaggi di errore migliorati

3. **`/api/loyalty/current-appointments/route.ts`**
   - Mostra appuntamenti confermati e completati

4. **`firestore.rules`**
   - Permessi aggiornati per listener real-time admin

5. **`loyalty-qr-screen.tsx`**
   - Listener real-time per rilevare scansione
   - Animazione successo quando QR viene scansionato

## Vantaggi del Nuovo Sistema

✅ **Controllo Totale**: I punti vengono assegnati solo se l'utente scansiona il QR
✅ **Sicurezza**: Verifica che l'utente sia quello corretto
✅ **Feedback Real-time**: L'admin vede immediatamente quando il QR viene scansionato
✅ **Prevenzione Frodi**: QR valido solo 1 minuto, usa-e-getta, chiusura automatica
✅ **Tracciabilità**: Ogni scansione è registrata con timestamp

## Comportamento Precedente (Rimosso)

❌ **PRIMA**: QR solo per appuntamenti completati
❌ **PROBLEMA**: Bisognava completare il servizio prima di generare il QR
❌ **PROBLEMA**: Rallentava il flusso di lavoro

## Comportamento Attuale

✅ **ORA**: Punti assegnati solo con scansione QR
✅ **VANTAGGIO**: Solo utenti registrati con app ricevono punti
✅ **VANTAGGIO**: Conferma presenza fisica del cliente
