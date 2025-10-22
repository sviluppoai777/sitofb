// Script per aggiornare gli orari dei barbieri nel database Firebase
// Eseguire con: node update-barber-hours.js

const { initializeApp } = require('firebase/app');
const { getFirestore, doc, updateDoc } = require('firebase/firestore');

// Configurazione Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDRr7PuWTz2WzJhbBKV5BYXCJ4oS6zzfa0",
  authDomain: "taglio-corto-pfchj.firebaseapp.com",
  projectId: "taglio-corto-pfchj",
  storageBucket: "taglio-corto-pfchj.firebasestorage.app",
  messagingSenderId: "1042150530139",
  appId: "1:1042150530139:web:784d9893d00ea3122ab37e"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Nuovi orari per i barbieri
const newWorkingHours = {
  // Francesco (op1)
  op1: {
    tuesday: { start: "12:00", end: "19:30" },
    wednesday: { start: "12:00", end: "19:30" },
    thursday: { start: "12:00", end: "19:30" },
    friday: { start: "12:00", end: "19:30" },
    saturday: { start: "07:00", end: "18:00" },
  },
  // Giuseppe (op2)
  op2: {
    tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    saturday: { start: "07:00", end: "18:00" },
  },
  // Walter (op3)
  op3: {
    tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    saturday: { start: "07:00", end: "18:00" },
  }
};

async function updateBarberHours() {
  try {
    console.log('Aggiornamento orari barbieri in corso...');
    
    for (const [barberId, workingHours] of Object.entries(newWorkingHours)) {
      const barberRef = doc(db, 'barbers', barberId);
      await updateDoc(barberRef, {
        workingHours: workingHours
      });
      console.log(`✅ Orari aggiornati per ${barberId}`);
    }
    
    console.log('🎉 Tutti gli orari sono stati aggiornati con successo!');
    
    // Mostra i nuovi orari
    console.log('\n📅 NUOVI ORARI:');
    console.log('Walter & Giuseppe:');
    console.log('  Martedì - Venerdì: 7:00-11:00, 15:30-19:00');
    console.log('  Sabato: 7:00-18:00');
    console.log('\nFrancesco:');
    console.log('  Martedì - Venerdì: 12:00-19:30');
    console.log('  Sabato: 7:00-18:00');
    
  } catch (error) {
    console.error('❌ Errore durante l\'aggiornamento:', error);
  }
}

updateBarberHours();
