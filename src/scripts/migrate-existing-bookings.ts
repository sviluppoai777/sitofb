/**
 * Script di Migrazione: Aggiorna prenotazioni esistenti per sistema multi-slot
 * 
 * Questo script:
 * 1. Trova tutte le prenotazioni esistenti senza campi multi-slot
 * 2. Aggiunge isPrimary: true alle prenotazioni esistenti
 * 3. Crea documenti placeholder per servizi 60+ minuti
 */

import { db } from '../lib/firebase';
import {
  collection,
  getDocs,
  writeBatch,
  doc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { getSlotsNeededForService } from '../lib/utils';

const BLOCKED_USER_ID = 'SYSTEM_BLOCKED_SLOT';
const BLOCKED_USER_NAME = 'Slot Occupato';

interface ExistingBooking {
  id: string;
  appointmentDate: string;
  appointmentTime: string;
  operatorId: string;
  operatorName: string;
  serviceId: string;
  serviceName: string;
  serviceDuration: number;
  userName: string;
  userEmail: string;
  userPhone?: string;
  userId?: string;
  status: string;
  source?: string;
  createdAt: any;
  updatedAt: any;
  isPrimary?: boolean;
  isPlaceholder?: boolean;
}

async function migrateExistingBookings() {
  console.log('🚀 Inizio migrazione prenotazioni esistenti...\n');

  try {
    // 1. Ottieni tutte le prenotazioni
    const bookingsRef = collection(db, 'bookings');
    const snapshot = await getDocs(bookingsRef);
    
    console.log(`📊 Trovate ${snapshot.size} prenotazioni totali`);

    // 2. Filtra prenotazioni da migrare (senza isPrimary)
    const bookingsToMigrate: ExistingBooking[] = [];
    
    snapshot.docs.forEach(docSnap => {
      const data = docSnap.data() as ExistingBooking;
      
      // Migra solo se non ha già i campi multi-slot
      if (data.isPrimary === undefined && data.isPlaceholder === undefined) {
        bookingsToMigrate.push({
          ...data,
          id: docSnap.id,
        });
      }
    });

    console.log(`✅ ${bookingsToMigrate.length} prenotazioni da migrare\n`);

    if (bookingsToMigrate.length === 0) {
      console.log('✨ Nessuna prenotazione da migrare. Tutto aggiornato!');
      return;
    }

    // 3. Raggruppa per batch (max 500 operazioni per batch)
    const BATCH_SIZE = 500;
    let totalPlaceholdersCreated = 0;
    let totalUpdated = 0;

    for (let i = 0; i < bookingsToMigrate.length; i += BATCH_SIZE) {
      const batchBookings = bookingsToMigrate.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);
      let operationsCount = 0;

      for (const booking of batchBookings) {
        // Skip se appointmentTime è undefined
        if (!booking.appointmentTime) {
          console.log(`⚠️  Saltato: ${booking.userName} - appointmentTime mancante (ID: ${booking.id})`);
          continue;
        }
        
        // 4. Aggiorna documento esistente con isPrimary: true
        const bookingRef = doc(db, 'bookings', booking.id);
        batch.update(bookingRef, {
          isPrimary: true,
          isPlaceholder: false,
          startTime: booking.appointmentTime,
          slotIndex: 0,
        });
        operationsCount++;
        totalUpdated++;

        console.log(`📝 Aggiornato: ${booking.userName} - ${booking.appointmentDate} ${booking.appointmentTime} (${booking.serviceName})`);

        // 5. Crea placeholder se servizio > 30 minuti
        const serviceDuration = booking.serviceDuration || 30;
        
        if (serviceDuration > 30) {
          const slotsNeeded = getSlotsNeededForService(
            booking.appointmentTime,
            serviceDuration
          );

          // Crea placeholder per slot secondari (skip il primo)
          for (let slotIndex = 1; slotIndex < slotsNeeded.length; slotIndex++) {
            const slotTime = slotsNeeded[slotIndex];
            
            // Verifica che non esista già un placeholder per questo slot
            const existingPlaceholder = bookingsToMigrate.find(b => 
              b.appointmentDate === booking.appointmentDate &&
              b.appointmentTime === slotTime &&
              b.operatorId === booking.operatorId
            );

            if (!existingPlaceholder) {
              const placeholderRef = doc(collection(db, 'bookings'));
              
              batch.set(placeholderRef, {
                appointmentDate: booking.appointmentDate,
                appointmentTime: slotTime,
                startTime: booking.appointmentTime,
                operatorId: booking.operatorId,
                operatorName: booking.operatorName,
                serviceId: booking.serviceId,
                serviceName: booking.serviceName,
                serviceDuration: booking.serviceDuration,
                userId: BLOCKED_USER_ID,
                userName: BLOCKED_USER_NAME,
                userEmail: '',
                userPhone: '',
                status: booking.status,
                source: booking.source || 'web',
                isPrimary: false,
                isPlaceholder: true,
                linkedToUserId: booking.userId || booking.userEmail,
                linkedToSlot: booking.appointmentTime,
                slotIndex: slotIndex,
                createdAt: booking.createdAt || serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              
              operationsCount++;
              totalPlaceholdersCreated++;

              console.log(`  ➕ Placeholder creato: ${slotTime} (slot ${slotIndex})`);
            }
          }
        }
      }

      // 6. Commit batch
      if (operationsCount > 0) {
        await batch.commit();
        console.log(`\n✅ Batch ${Math.floor(i / BATCH_SIZE) + 1} completato (${operationsCount} operazioni)\n`);
      }
    }

    // 7. Riepilogo
    console.log('\n🎉 Migrazione completata!');
    console.log(`📊 Statistiche:`);
    console.log(`   - Prenotazioni aggiornate: ${totalUpdated}`);
    console.log(`   - Placeholder creati: ${totalPlaceholdersCreated}`);
    console.log(`   - Totale operazioni: ${totalUpdated + totalPlaceholdersCreated}`);

  } catch (error) {
    console.error('❌ Errore durante la migrazione:', error);
    throw error;
  }
}

// Esegui migrazione
migrateExistingBookings()
  .then(() => {
    console.log('\n✨ Script completato con successo!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script fallito:', error);
    process.exit(1);
  });
