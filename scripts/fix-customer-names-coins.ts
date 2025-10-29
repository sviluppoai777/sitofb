// fix-customer-names-coins.ts
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { config } from 'dotenv';
import { resolve } from 'path';

// Carica variabili d'ambiente
config({ path: resolve(process.cwd(), '.env.local') });

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.error('❌ Variabili d\'ambiente mancanti!');
  process.exit(1);
}

// Initialize Admin SDK
if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    } as any),
  });
}

const db = getFirestore();

async function fixCustomerNames() {
  console.log('🔧 Inizio correzione nomi clienti in customer_coins_balance...\n');

  try {
    // 1. Ottieni tutti i documenti customer_coins_balance
    const coinsBalanceSnapshot = await db.collection('customer_coins_balance').get();
    console.log(`📊 Trovati ${coinsBalanceSnapshot.size} clienti con FBCoins\n`);

    let fixed = 0;
    let alreadyOk = 0;
    let notFound = 0;

    // 2. Per ogni cliente, verifica se ha il nome
    for (const doc of coinsBalanceSnapshot.docs) {
      const data = doc.data();
      const customerId = doc.id;
      const currentName = data.customerName;

      // Se ha già un nome valido, salta
      if (currentName && currentName.trim() !== '') {
        console.log(`✓ ${customerId}: Nome già presente (${currentName})`);
        alreadyOk++;
        continue;
      }

      console.log(`⚠️  ${customerId}: Nome mancante, cerco negli appuntamenti...`);

      // 3. Cerca il nome negli appuntamenti di questo utente
      const appointmentsSnapshot = await db.collection('bookings')
        .where('userId', '==', customerId)
        .limit(1)
        .get();

      if (appointmentsSnapshot.empty) {
        console.log(`   ❌ Nessun appuntamento trovato per ${customerId}`);
        notFound++;
        continue;
      }

      const appointment = appointmentsSnapshot.docs[0].data();
      const userName = appointment.userName;
      const userEmail = appointment.userEmail || data.customerEmail || '';
      const userPhone = appointment.userPhone || data.customerPhone || '';

      if (!userName || userName.trim() === '') {
        console.log(`   ❌ Nome non disponibile negli appuntamenti`);
        notFound++;
        continue;
      }

      // 4. Aggiorna il documento con il nome trovato
      await db.collection('customer_coins_balance').doc(customerId).update({
        customerName: userName,
        customerEmail: userEmail,
        customerPhone: userPhone
      });

      console.log(`   ✅ Aggiornato: ${userName} (${userEmail})`);
      fixed++;
    }

    console.log('\n📊 Riepilogo:');
    console.log(`   ✅ Corretti: ${fixed}`);
    console.log(`   ✓ Già OK: ${alreadyOk}`);
    console.log(`   ❌ Non trovati: ${notFound}`);
    console.log(`   📊 Totale: ${coinsBalanceSnapshot.size}`);

    console.log('\n✅ Migrazione completata!');

  } catch (error: any) {
    console.error('❌ Errore durante la migrazione:', error);
    process.exit(1);
  }
}

fixCustomerNames();
