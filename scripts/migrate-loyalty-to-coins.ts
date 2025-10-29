/**
 * Script di migrazione da loyaltyPoints a FB Coins System
 * 
 * Questo script:
 * 1. Legge tutti i dati da loyaltyPoints
 * 2. Crea customer_coins_balance per ogni cliente
 * 3. Crea coins_transactions per lo storico
 * 4. Mantiene i dati originali in loyaltyPoints (backup)
 * 
 * IMPORTANTE: Eseguire solo UNA volta!
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// Inizializza Firebase Admin
const serviceAccountPath = path.join(__dirname, '..', 'serviceaccount.json');
const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

interface LoyaltyPointsOld {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  points: number;
  totalEarned: number;
  totalRedeemed: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  lastUpdated: admin.firestore.Timestamp;
  history?: Array<{
    id: string;
    type: string;
    points: number;
    reason: string;
    createdAt: admin.firestore.Timestamp;
    appointmentId?: string;
  }>;
}

async function migrateLoyaltyToCoins() {
  console.log('🚀 Inizio migrazione da loyaltyPoints a FB Coins...\n');

  try {
    // 1. Leggi tutti i clienti da loyaltyPoints
    console.log('📖 Lettura dati da loyaltyPoints...');
    const loyaltySnapshot = await db.collection('loyaltyPoints').get();
    console.log(`✅ Trovati ${loyaltySnapshot.size} clienti\n`);

    if (loyaltySnapshot.empty) {
      console.log('⚠️  Nessun cliente da migrare');
      return;
    }

    let migratedCount = 0;
    let errorCount = 0;

    // 2. Migra ogni cliente
    for (const doc of loyaltySnapshot.docs) {
      const oldData = doc.data() as LoyaltyPointsOld;
      const customerId = doc.id;

      try {
        console.log(`\n🔄 Migrazione cliente: ${oldData.customerName} (${customerId})`);

        // Verifica se già migrato
        const existingBalance = await db.collection('customer_coins_balance').doc(customerId).get();
        if (existingBalance.exists) {
          console.log(`⏭️  Cliente già migrato, skip`);
          continue;
        }

        // 3. Crea customer_coins_balance
        const coinsBalance = {
          customerId,
          customerName: oldData.customerName,
          customerEmail: oldData.customerEmail || '',
          customerPhone: oldData.customerPhone || '',
          totalCoins: oldData.points || 0, // Converti punti -> coins (1:1)
          availableCoins: oldData.points || 0,
          lockedCoins: 0,
          tier: oldData.tier || 'bronze',
          lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          // Metadata migrazione
          migratedFrom: 'loyaltyPoints',
          migratedAt: admin.firestore.FieldValue.serverTimestamp(),
          oldTotalEarned: oldData.totalEarned || 0,
          oldTotalRedeemed: oldData.totalRedeemed || 0
        };

        await db.collection('customer_coins_balance').doc(customerId).set(coinsBalance);
        console.log(`  ✅ Creato saldo coins: ${coinsBalance.totalCoins} coins`);

        // 4. Migra storico transazioni (se esiste)
        if (oldData.history && oldData.history.length > 0) {
          console.log(`  📝 Migrazione ${oldData.history.length} transazioni...`);
          
          const batch = db.batch();
          let batchCount = 0;

          for (const transaction of oldData.history) {
            const transactionId = `migrated_${transaction.id}`;
            const transactionRef = db.collection('coins_transactions').doc(transactionId);

            // Converti tipo transazione
            let type: 'earned' | 'spent' | 'bonus' = 'earned';
            if (transaction.type === 'redeem') type = 'spent';
            else if (transaction.type === 'adjust') type = 'bonus';

            batch.set(transactionRef, {
              id: transactionId,
              customerId,
              type,
              amount: transaction.type === 'redeem' ? -Math.abs(transaction.points) : transaction.points,
              reason: transaction.reason || 'Transazione migrata',
              appointmentId: transaction.appointmentId || null,
              createdAt: transaction.createdAt || admin.firestore.FieldValue.serverTimestamp(),
              // Metadata migrazione
              migratedFrom: 'loyaltyPoints',
              originalTransactionId: transaction.id
            });

            batchCount++;

            // Commit batch ogni 500 operazioni (limite Firestore)
            if (batchCount >= 500) {
              await batch.commit();
              console.log(`    💾 Salvate ${batchCount} transazioni`);
              batchCount = 0;
            }
          }

          // Commit transazioni rimanenti
          if (batchCount > 0) {
            await batch.commit();
            console.log(`    💾 Salvate ${batchCount} transazioni`);
          }

          console.log(`  ✅ Migrate ${oldData.history.length} transazioni`);
        }

        migratedCount++;
        console.log(`✅ Cliente migrato con successo`);

      } catch (error: any) {
        errorCount++;
        console.error(`❌ Errore migrazione cliente ${customerId}:`, error.message);
      }
    }

    // 5. Riepilogo
    console.log('\n' + '='.repeat(60));
    console.log('📊 RIEPILOGO MIGRAZIONE');
    console.log('='.repeat(60));
    console.log(`✅ Clienti migrati: ${migratedCount}`);
    console.log(`❌ Errori: ${errorCount}`);
    console.log(`📦 Totale clienti: ${loyaltySnapshot.size}`);
    console.log('='.repeat(60));

    if (errorCount === 0) {
      console.log('\n🎉 Migrazione completata con successo!');
      console.log('\n⚠️  IMPORTANTE:');
      console.log('   - I dati originali in loyaltyPoints sono stati mantenuti come backup');
      console.log('   - Verifica i dati in customer_coins_balance prima di eliminare loyaltyPoints');
      console.log('   - Aggiorna tutti i componenti UI per usare le nuove collections');
    } else {
      console.log('\n⚠️  Migrazione completata con errori. Controlla i log sopra.');
    }

  } catch (error: any) {
    console.error('\n❌ ERRORE FATALE:', error);
    throw error;
  }
}

// Esegui migrazione
migrateLoyaltyToCoins()
  .then(() => {
    console.log('\n✅ Script completato');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script fallito:', error);
    process.exit(1);
  });
