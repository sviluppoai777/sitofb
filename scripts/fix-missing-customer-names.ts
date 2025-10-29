/**
 * Script per correggere i customerName mancanti nei documenti customer_coins_balance
 * Recupera i nomi dai documenti users e aggiorna customer_coins_balance
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Inizializza Firebase Admin
if (getApps().length === 0) {
  const serviceAccount = {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  };

  initializeApp({
    credential: cert(serviceAccount as any),
  });
}

const db = getFirestore();

async function fixMissingCustomerNames() {
  console.log('🔍 Inizio correzione customerName mancanti...\n');

  try {
    // 1. Ottieni tutti i documenti customer_coins_balance
    const coinsBalanceRef = db.collection('customer_coins_balance');
    const coinsSnapshot = await coinsBalanceRef.get();

    console.log(`📊 Trovati ${coinsSnapshot.size} documenti customer_coins_balance\n`);

    let fixed = 0;
    let skipped = 0;
    let errors = 0;

    // 2. Per ogni documento, verifica se customerName è vuoto
    for (const doc of coinsSnapshot.docs) {
      const data = doc.data();
      const customerId = doc.id;
      const customerName = data.customerName || '';

      // Se il nome è vuoto o mancante, cerca nei documenti users
      if (!customerName || customerName.trim() === '') {
        console.log(`⚠️  CustomerName vuoto per customerId: ${customerId}`);

        try {
          // Cerca il documento user corrispondente
          const userRef = db.collection('users').doc(customerId);
          const userSnap = await userRef.get();

          if (userSnap.exists) {
            const userData = userSnap.data()!;
            const userName = userData.name || userData.displayName || '';

            if (userName && userName.trim() !== '') {
              // Aggiorna il documento customer_coins_balance con il nome corretto
              await coinsBalanceRef.doc(customerId).update({
                customerName: userName,
                customerEmail: userData.email || data.customerEmail || '',
                customerPhone: userData.phone || data.customerPhone || ''
              });

              console.log(`✅ Aggiornato: ${customerId} -> ${userName}`);
              fixed++;
            } else {
              console.log(`⚠️  Nome non trovato nel documento user per: ${customerId}`);
              
              // Se non c'è nome nel documento user, cerca nelle prenotazioni
              const bookingsRef = db.collection('bookings');
              const bookingsQuery = bookingsRef.where('userId', '==', customerId).limit(1);
              const bookingsSnap = await bookingsQuery.get();

              if (!bookingsSnap.empty) {
                const bookingData = bookingsSnap.docs[0].data();
                const bookingName = bookingData.userName || '';
                
                if (bookingName && bookingName.trim() !== '') {
                  await coinsBalanceRef.doc(customerId).update({
                    customerName: bookingName,
                    customerEmail: bookingData.userEmail || data.customerEmail || '',
                    customerPhone: bookingData.userPhone || data.customerPhone || ''
                  });

                  console.log(`✅ Aggiornato da booking: ${customerId} -> ${bookingName}`);
                  fixed++;
                } else {
                  console.log(`❌ Impossibile trovare nome per: ${customerId}`);
                  errors++;
                }
              } else {
                console.log(`❌ Nessuna prenotazione trovata per: ${customerId}`);
                errors++;
              }
            }
          } else {
            console.log(`⚠️  Documento user non trovato per: ${customerId}`);
            
            // Cerca nelle prenotazioni come fallback
            const bookingsRef = db.collection('bookings');
            const bookingsQuery = bookingsRef.where('userId', '==', customerId).limit(1);
            const bookingsSnap = await bookingsQuery.get();

            if (!bookingsSnap.empty) {
              const bookingData = bookingsSnap.docs[0].data();
              const bookingName = bookingData.userName || '';
              
              if (bookingName && bookingName.trim() !== '') {
                await coinsBalanceRef.doc(customerId).update({
                  customerName: bookingName,
                  customerEmail: bookingData.userEmail || data.customerEmail || '',
                  customerPhone: bookingData.userPhone || data.customerPhone || ''
                });

                console.log(`✅ Aggiornato da booking: ${customerId} -> ${bookingName}`);
                fixed++;
              } else {
                console.log(`❌ Impossibile trovare nome per: ${customerId}`);
                errors++;
              }
            } else {
              console.log(`❌ Nessuna prenotazione trovata per: ${customerId}`);
              errors++;
            }
          }
        } catch (error) {
          console.error(`❌ Errore durante l'aggiornamento di ${customerId}:`, error);
          errors++;
        }

        console.log(''); // Riga vuota per separare
      } else {
        skipped++;
      }
    }

    console.log('\n📊 Riepilogo:');
    console.log(`✅ Corretti: ${fixed}`);
    console.log(`⏭️  Saltati (già corretti): ${skipped}`);
    console.log(`❌ Errori: ${errors}`);
    console.log(`📝 Totale: ${coinsSnapshot.size}`);

  } catch (error) {
    console.error('❌ Errore durante l\'esecuzione dello script:', error);
    process.exit(1);
  }
}

// Esegui lo script
fixMissingCustomerNames()
  .then(() => {
    console.log('\n✅ Script completato con successo!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script fallito:', error);
    process.exit(1);
  });
