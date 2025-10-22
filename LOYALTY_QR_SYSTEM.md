# 🎯 Sistema Fedeltà con QR Code - FB Parrucchieri

## 📋 Panoramica

Sistema completo di punti fedeltà con check-in tramite QR code per garantire che solo i clienti che hanno effettivamente completato l'appuntamento possano ricevere i punti.

## 🏗️ Architettura

### Flow Completo

```
1. Barbiere apre "Schermo QR" su tablet/monitor
   ↓
2. Sistema mostra max 3 appuntamenti dell'ora corrente (±60 min)
   ↓
3. Cliente finisce servizio → barbiere clicca sul suo nome
   ↓
4. Sistema genera QR code univoco (valido 3 minuti)
   ↓
5. Cliente scansiona con app mobile
   ↓
6. Backend verifica:
   - Token valido e non scaduto
   - Match userId con appuntamento
   - Appuntamento non già rivendicato
   ↓
7. Punto assegnato ✓ (transazione atomica)
```

## 🗄️ Struttura Database Firebase

### Collections

#### `appointments`
```typescript
{
  id: string,
  userId: string,
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  date: string, // "YYYY-MM-DD"
  time: string, // "HH:MM"
  operatorId: string,
  serviceId: string,
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed',
  loyaltyPointClaimed: boolean, // ✨ Nuovo
  loyaltyClaimedAt: Timestamp, // ✨ Nuovo
  createdAt: Timestamp
}
```

#### `loyaltyPoints`
```typescript
{
  userId: string, // Document ID
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  points: number,
  totalEarned: number,
  totalRedeemed: number,
  tier: 'bronze' | 'silver' | 'gold' | 'platinum',
  lastUpdated: Timestamp,
  history: LoyaltyTransaction[]
}
```

#### `qrCodeSessions` (temporanee)
```typescript
{
  token: string, // Document ID (hash univoco)
  appointmentId: string,
  userId: string,
  userName: string,
  barberId: string,
  expiresAt: Timestamp, // +3 minuti
  used: boolean,
  createdAt: Timestamp
}
```

## 🔌 API Endpoints

### 1. GET `/api/loyalty/current-appointments`

Ottiene appuntamenti nell'intervallo ±60 minuti dall'ora corrente.

**Query Parameters:**
- `barberId` (optional): Filtra per barbiere specifico

**Response:**
```json
{
  "success": true,
  "appointments": [
    {
      "id": "apt_123",
      "userId": "user_456",
      "customerName": "Mario Rossi",
      "date": "2025-10-19",
      "time": "15:00",
      "operatorId": "barber_1",
      "status": "completed",
      "loyaltyPointClaimed": false
    }
  ],
  "count": 3
}
```

### 2. POST `/api/loyalty/qr-generate`

Genera QR code per un appuntamento specifico.

**Request:**
```json
{
  "appointmentId": "apt_123"
}
```

**Response:**
```json
{
  "success": true,
  "qrData": "{\"token\":\"abc123...\",\"type\":\"loyalty_checkin\",\"appointmentId\":\"apt_123\"}",
  "token": "abc123...",
  "expiresAt": 1729351200000,
  "userName": "Mario Rossi",
  "expiryMinutes": 3
}
```

**Validazioni:**
- ✅ Appuntamento esiste
- ✅ Status = 'completed'
- ✅ Non già rivendicato
- ✅ Ha userId (utente registrato)

### 3. POST `/api/loyalty/qr-scan`

Scansione QR da app cliente per rivendicare punto.

**Request:**
```json
{
  "token": "abc123...",
  "userId": "user_456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Punto fedeltà assegnato!",
  "totalPoints": 15,
  "tier": "silver"
}
```

**Validazioni:**
- ✅ Token esiste e non scaduto
- ✅ Token non già usato
- ✅ Match userId (SICUREZZA!)
- ✅ Appuntamento valido
- ✅ Transazione atomica

## 🖥️ Componenti Frontend

### Admin - Schermo QR (`/admin/loyalty-qr`)

**Componente:** `LoyaltyQRScreen`

**Features:**
- Auto-refresh ogni 30 secondi
- Mostra max 3 appuntamenti più vicini
- Genera QR al click
- Countdown 3 minuti
- Auto-chiusura alla scadenza

**UI:**
```
┌─────────────────────────────────────┐
│  Punti Fedeltà - QR Check-in        │
│  [Aggiorna]                          │
├─────────────────────────────────────┤
│  ┌──────┐  ┌──────┐  ┌──────┐      │
│  │ 👤   │  │ 👤   │  │ 👤   │      │
│  │Mario │  │Luca  │  │Anna  │      │
│  │15:00 │  │15:15 │  │15:30 │      │
│  └──────┘  └──────┘  └──────┘      │
└─────────────────────────────────────┘
```

**Schermo QR Attivo:**
```
┌─────────────────────────────────────┐
│         Mario Rossi                  │
│  Scansiona il QR con la tua app     │
├─────────────────────────────────────┤
│         ┌─────────┐                 │
│         │ QR CODE │                 │
│         │  [█▓▒░] │                 │
│         └─────────┘                 │
│                                      │
│         ⏱️ 2:45                     │
│                                      │
│         [Annulla]                    │
└─────────────────────────────────────┘
```

### Admin - Gestione Punti (`/admin/loyalty`)

**Componente:** `LoyaltyManager`

**Features:**
- Visualizza tutti i clienti
- Statistiche aggregate
- Aggiungi/Riscatta/Modifica punti manualmente
- Ricerca clienti
- Visualizza tier e storico

## 🔒 Sicurezza Implementata

### ✅ Livello 1: Token Temporaneo
- QR valido solo 3 minuti
- Token univoco generato con `crypto.randomBytes(32)`
- Eliminato automaticamente dopo uso o scadenza

### ✅ Livello 2: Verifica Utente
```typescript
if (userId !== qrSession.userId) {
  return { error: 'QR non valido per questo utente' };
}
```

### ✅ Livello 3: Monouso
- Flag `used` nel database
- QR eliminato dopo scansione
- Impossibile riutilizzare

### ✅ Livello 4: Transazione Atomica
```typescript
await runTransaction(db, async (transaction) => {
  // Verifica appuntamento
  // Aggiorna loyaltyPointClaimed
  // Aggiungi punto fedeltà
  // Incrementa contatore utente
});
```

### ✅ Livello 5: Validazioni Multiple
- Appuntamento completato
- Non già rivendicato
- Utente registrato (ha userId)
- Match appuntamento-utente

## 📱 Integrazione App Cliente

### Scanner QR (da implementare nell'app)

```typescript
// Esempio con react-qr-scanner
import { QrScanner } from '@yudiel/react-qr-scanner';

function ScanQRScreen() {
  const handleScan = async (result) => {
    if (!result) return;
    
    try {
      const qrData = JSON.parse(result);
      
      const res = await fetch('/api/loyalty/qr-scan', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}` 
        },
        body: JSON.stringify({ 
          token: qrData.token,
          userId: currentUser.uid 
        })
      });
      
      const data = await res.json();
      
      if (data.success) {
        showSuccessAlert(`Punto assegnato! Totale: ${data.totalPoints}`);
      }
    } catch (error) {
      showErrorAlert('QR non valido');
    }
  };

  return (
    <QrScanner
      onDecode={handleScan}
      onError={(error) => console.error(error)}
    />
  );
}
```

## 🎨 Sistema Tier

| Tier | Punti Minimi | Moltiplicatore | Colore |
|------|--------------|----------------|--------|
| 🥉 Bronzo | 0 | 1x | Arancione |
| 🥈 Argento | 100 | 1.2x | Grigio |
| 🥇 Oro | 300 | 1.5x | Giallo |
| 💎 Platino | 500 | 2x | Viola |

## 📊 Configurazione Default

```typescript
{
  pointsPerEuro: 1,      // 1 punto per ogni euro speso
  pointsPerVisit: 10,    // 10 punti bonus per visita
  redeemRate: 100,       // 100 punti = 1€ sconto
  tiers: { ... }
}
```

## 🚀 Setup e Deploy

### 1. Installa Dipendenze
```bash
npm install qrcode.react
npm install --save-dev @types/qrcode.react
```

### 2. Configura Firebase
Le collections verranno create automaticamente al primo utilizzo.

### 3. Accedi al Sistema
- **Admin Dashboard**: `/admin`
- **Gestione Punti**: `/admin/loyalty`
- **Schermo QR**: `/admin/loyalty-qr`

### 4. Workflow Operativo

**Setup Iniziale:**
1. Barbiere fa login su `/admin`
2. Apre `/admin/loyalty-qr` su tablet/monitor grande
3. Lascia schermo sempre aperto

**Per Ogni Cliente:**
1. Completa servizio
2. Clicca nome cliente sullo schermo
3. Cliente scansiona QR con app
4. Punto assegnato automaticamente ✅

## 🔧 Manutenzione

### Pulizia QR Scaduti (automatica)
I QR scaduti vengono eliminati automaticamente quando:
- Scade il timer (3 minuti)
- Viene scansionato con successo
- Viene annullato manualmente

### Monitoraggio
Tutti gli eventi vengono loggati in:
- `loyaltyPoints.history[]` - Storico transazioni
- `appointments.loyaltyClaimedAt` - Timestamp rivendicazione

## 📈 Metriche Disponibili

- Clienti totali nel programma
- Punti totali distribuiti
- Media punti per cliente
- Distribuzione per tier
- Tasso di redemption
- Appuntamenti con check-in completato

## 🎯 Best Practices

1. **Schermo sempre visibile**: Lascia `/admin/loyalty-qr` aperto su tablet
2. **Conferma verbale**: Chiedi al cliente di confermare la scansione
3. **Gestione errori**: Se QR scade, genera nuovo codice
4. **Privacy**: Non mostrare dati sensibili sullo schermo pubblico
5. **Backup**: Sistema salva tutto in Firebase (già replicato)

---

**Sistema pronto per produzione! 🎉**
