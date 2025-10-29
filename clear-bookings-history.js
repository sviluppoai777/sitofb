const admin = require('firebase-admin');
const serviceAccount = require('./serviceaccount.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function clearBookingsHistory() {
  try {
    console.log('🗑️  Cancellazione cronologia appuntamenti...\n');
    
    // Chiedi conferma
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise((resolve) => {
      readline.question('⚠️  ATTENZIONE: Questa operazione cancellerà TUTTI gli appuntamenti.\nSei sicuro? (scrivi "CONFERMA" per procedere): ', resolve);
    });
    readline.close();

    if (answer !== 'CONFERMA') {
      console.log('❌ Operazione annullata.');
      process.exit(0);
    }

    console.log('\n📋 Recupero appuntamenti...');
    const bookingsSnapshot = await db.collection('bookings').get();
    
    if (bookingsSnapshot.empty) {
      console.log('✅ Nessun appuntamento da cancellare.');
      process.exit(0);
    }

    console.log(`📊 Trovati ${bookingsSnapshot.size} appuntamenti\n`);

    // Cancella in batch (max 500 per batch)
    const batchSize = 500;
    let deletedCount = 0;
    
    for (let i = 0; i < bookingsSnapshot.docs.length; i += batchSize) {
      const batch = db.batch();
      const batchDocs = bookingsSnapshot.docs.slice(i, i + batchSize);
      
      batchDocs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      deletedCount += batchDocs.length;
      console.log(`✅ Cancellati ${deletedCount}/${bookingsSnapshot.size} appuntamenti`);
    }

    console.log('\n🎉 Cronologia appuntamenti cancellata con successo!');
    console.log(`📊 Totale appuntamenti eliminati: ${deletedCount}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Errore:', error.message);
    process.exit(1);
  }
}

clearBookingsHistory();
