# Setup Firebase Admin SDK

Per far funzionare il sistema QR fedeltà, devi configurare l'Admin SDK.

## Opzione 1: Variabile d'ambiente (Consigliata per produzione)

1. Apri il file `serviceaccount.json`
2. Copia tutto il contenuto (è un JSON)
3. Apri il file `.env.local`
4. Aggiungi questa riga alla fine:

```
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"...tutto il contenuto del file su una riga..."}
```

**IMPORTANTE**: Il JSON deve essere su una singola riga, senza spazi o a capo.

## Opzione 2: File locale (Più semplice per sviluppo)

Modifica `src/lib/server/firebaseAdmin.ts`:

```typescript
import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import serviceAccount from '../../../serviceaccount.json';

let adminApp: App | undefined;

export function getAdminApp() {
  if (!getApps().length) {
    adminApp = initializeApp({
      credential: cert(serviceAccount as any)
    });
  }
  return adminApp!; 
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export const adminDb = getFirestore(getAdminApp());
```

## Dopo la configurazione

Riavvia il server:
```bash
npm run dev
```

Poi vai su `/admin/loyalty-qr` e dovrebbe funzionare!
