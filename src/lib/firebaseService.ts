

import { db } from './firebase';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
  runTransaction,
  Timestamp,
  orderBy,
  startAt,
  endAt,
  getDoc,
  setDoc,
  arrayUnion,
  arrayRemove,
  arrayRemove as firestoreArrayRemove,
} from 'firebase/firestore';
import type { Appointment, Barber, BarberDelay, Booking, User, Service, UnavailabilityPeriod, SlotNotification, UserWithLastAppointment } from '@/types';
import { format, startOfDay, endOfDay, parseISO, isWithinInterval, isAfter, isEqual, isBefore, compareAsc, parse, addMinutes, getDay, subDays, differenceInDays } from 'date-fns';
import { it } from 'date-fns/locale';
import { getSlotsNeededForService } from './utils';

const bookingsCollection = collection(db, 'bookings');
const usersCollection = collection(db, 'users');
const barberDelaysCollection = collection(db, 'barber_delays');
const servicesCollection = collection(db, 'services');
const barbersCollection = collection(db, 'barbers');
const slotNotificationsCollection = collection(db, 'slot_notifications');
const freedSlotsCollection = collection(db, 'freed_slots');
const userNotificationsCollection = collection(db, 'user_notifications');


// Helper to convert Firestore Timestamps to JS Date objects
const convertBookingTimestamps = (bookingData: any): Booking => {
  return {
    ...bookingData,
    id: bookingData.id,
    createdAt: bookingData.createdAt instanceof Timestamp ? bookingData.createdAt.toDate() : new Date(),
    updatedAt: bookingData.updatedAt instanceof Timestamp ? bookingData.updatedAt.toDate() : new Date(),
  } as Booking;
};

// Get all registered users
export const getRegisteredUsers = async (): Promise<User[]> => {
    const querySnapshot = await getDocs(collection(db, 'users'));
    if (querySnapshot.empty) {
        return [];
    }
    // Map Firestore document data to the User interface
    return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            uid: data.uid,
            fullName: data.fullName,
            email: data.email,
            phoneNumber: data.phoneNumber,
            createdAt: data.createdAt,
            isBanned: data.isBanned,
        } as User;
    });
};

// ---------------------------
// Users: Create / Update / Ban
// ---------------------------

/**
 * Create a user profile document bound to an existing Firebase Auth UID.
 * The document id will be the uid. This does NOT create an Auth account.
 */
export async function createUserProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
}): Promise<void> {
  const ref = doc(usersCollection, params.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    throw new Error('Esiste già un profilo per questo UID.');
  }
  await setDoc(ref, {
    uid: params.uid,
    fullName: params.fullName,
    email: params.email,
    phoneNumber: params.phoneNumber || null,
    createdAt: serverTimestamp(),
    isBanned: false,
  });
}

/** Update selected fields of a user profile. */
export async function updateUserProfile(userId: string, data: Partial<Pick<User, 'fullName' | 'email' | 'phoneNumber'>>): Promise<void> {
  const ref = doc(usersCollection, userId);
  const payload: any = { ...data };
  Object.keys(payload).forEach((k) => (payload[k] === undefined ? delete payload[k] : null));
  payload.updatedAt = serverTimestamp();
  await updateDoc(ref, payload);
}

/** Set or unset ban flag on a user profile. */
export async function setUserBanned(userId: string, banned: boolean): Promise<void> {
  const ref = doc(usersCollection, userId);
  await updateDoc(ref, { isBanned: banned, updatedAt: serverTimestamp() });
}

/** Delete a user profile document (does not delete Auth user). */
export async function deleteUserProfile(userId: string): Promise<void> {
  const ref = doc(usersCollection, userId);
  await deleteDoc(ref);
}


// Create a new booking
export const addBooking = async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'operatorName' | 'serviceName' | 'serviceDuration'>): Promise<string> => {
    // If booking is for a registered user, prevent banned users from booking
    if (bookingData.userId) {
      // Primary: users docs are keyed by UID
      const primaryRef = doc(usersCollection, bookingData.userId);
      const primarySnap = await getDoc(primaryRef);
      let isBanned = false;
      if (primarySnap.exists()) {
        isBanned = !!(primarySnap.data() as any)?.isBanned;
      } else {
        // Fallback: look up by uid field in case legacy docs used a different id
        const q = query(usersCollection, where('uid', '==', bookingData.userId));
        const s = await getDocs(q);
        if (!s.empty) {
          isBanned = !!(s.docs[0].data() as any)?.isBanned;
        }
      }
      if (isBanned) {
        throw new Error('Questo utente è bannato e non può prenotare.');
      }
    }

    const barbers = await getBarbers();
    const services = await getServices();
    const barber = barbers.find(b => b.id === bookingData.operatorId);
    const service = services.find(s => s.id === bookingData.serviceId);

    if (!barber || !service) {
      throw new Error("Barber or Service not found");
    }

    const serviceDuration = service.duration || 30;
    const selectedTime = bookingData.appointmentTime;
    
    // ⚠️ NUOVO: Calcola tutti gli slot necessari per il servizio
    const slotsToOccupy = getSlotsNeededForService(selectedTime, serviceDuration);
    
    // Costanti per slot placeholder
    const BLOCKED_USER_ID = 'SYSTEM_BLOCKED_SLOT';
    const BLOCKED_USER_NAME = 'Slot Occupato';
    
    // ⚠️ NUOVO: Usa batch per creare documenti multipli
    const batch = writeBatch(db);
    let primaryDocId = '';
    
    slotsToOccupy.forEach((slot, index) => {
      const docRef = doc(collection(db, 'bookings'));
      
      if (index === 0) {
        // ✅ SLOT PRIMARIO - Prenotazione REALE
        const primaryData: any = {
          ...bookingData,
          appointmentTime: slot,
          startTime: selectedTime,
          // Preserva il source originale se presente, altrimenti usa la logica di default
          source: bookingData.source || (bookingData.userId ? 'app' : 'web'),
          operatorName: barber.name,
          serviceName: service.name,
          serviceDuration: service.duration,
          status: 'confirmed' as const,
          isPrimary: true,
          isPlaceholder: false,
          slotIndex: index,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        if (!primaryData.userId) {
          delete primaryData.userId;
        }
        
        batch.set(docRef, primaryData);
        primaryDocId = docRef.id;
      } else {
        // 🚫 SLOT SECONDARIO - PLACEHOLDER
        const placeholderData: any = {
          ...bookingData,
          appointmentTime: slot,
          startTime: selectedTime,
          userId: BLOCKED_USER_ID,        // ⚠️ userId FITTIZIO
          userName: BLOCKED_USER_NAME,    // ⚠️ Nome generico
          userEmail: '',                  // ⚠️ No email
          userPhone: '',                  // ⚠️ No phone
          source: bookingData.source || (bookingData.userId ? 'app' : 'web'),
          operatorName: barber.name,
          serviceName: service.name,
          serviceDuration: service.duration,
          status: 'confirmed' as const,
          isPrimary: false,
          isPlaceholder: true,            // ⚠️ Flag placeholder
          linkedToUserId: bookingData.userId || bookingData.userEmail, // 🔗 Link all'utente reale
          linkedToSlot: selectedTime,     // 🔗 Link allo slot primario
          slotIndex: index,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        batch.set(docRef, placeholderData);
      }
    });
    
    // Commit batch
    await batch.commit();
    
    // User notification handled by backend Cloud Functions (onAppointmentCreated)

    return primaryDocId;
};

// Get all appointments for the admin dashboard
export const getAllAppointments = async (): Promise<Appointment[]> => {
  const q = query(bookingsCollection, orderBy('appointmentDate', 'desc'));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    return [];
  }
  
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      userId: data.userId || undefined,
      customerName: data.userName,
      customerPhone: data.userPhone || 'N/A',
      customerEmail: data.userEmail,
      date: data.appointmentDate,
      time: data.appointmentTime,
      operatorId: data.operatorId,
      serviceId: data.serviceId,
      status: data.status,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : undefined,
      consentAccepted: data.consentAccepted ?? true,
      loyaltyConsent: data.loyaltyConsent ?? false,
      source: data.source,
    };
  });
};


/**
 * @deprecated This function violates Firestore Security Rules (requires 'list' permission).
 * Use Cloud Function getOccupiedSlots instead for secure slot availability checking.
 * See: src/lib/cloudFunctions.ts
 * 
 * This function is kept only for admin panel usage where user has elevated permissions.
 */
export const getBookingsForDateRange = async (startDate: Date, endDate: Date): Promise<any[]> => {
  const q = query(
    bookingsCollection,
    where('appointmentDate', '>=', format(startDate, 'yyyy-MM-dd')),
    where('appointmentDate', '<=', format(endDate, 'yyyy-MM-dd'))
  );
  const querySnapshot = await getDocs(q);
  if (querySnapshot.empty) {
    return [];
  }
  // Return the raw data needed for availability calculation
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};



// Update an existing appointment and handle notifications
export const updateAppointment = async (appointmentId: string, data: Partial<Appointment>) => {
  const appointmentRef = doc(db, 'bookings', appointmentId);
  const barbers = await getBarbers();
  const services = await getServices();
  
  let oldBookingData: Booking | null = null;
  await runTransaction(db, async (transaction) => {
    const appointmentDoc = await transaction.get(appointmentRef);
    if (!appointmentDoc.exists()) {
      throw new Error("Appuntamento da aggiornare non trovato.");
    }
    
    oldBookingData = appointmentDoc.data() as Booking;

    const newBarber = barbers.find(b => b.id === (data.operatorId || oldBookingData!.operatorId));
    const newService = services.find(s => s.id === (data.serviceId || oldBookingData!.serviceId));
    
    const updateData: Partial<Booking> & {userId?: string | null} = {
      userName: data.customerName,
      userPhone: data.customerPhone,
      userEmail: data.customerEmail,
      appointmentDate: data.date ? format(new Date(data.date), 'yyyy-MM-dd') : undefined,
      appointmentTime: data.time,
      operatorId: data.operatorId,
      serviceId: data.serviceId,
      status: data.status,
      operatorName: newBarber?.name,
      serviceName: newService?.name,
      serviceDuration: newService?.duration,
      updatedAt: serverTimestamp(),
      source: data.source,
      userId: data.userId,
    };
    
    if (updateData.userId === undefined) {
      delete updateData.userId;
    }
    
    Object.keys(updateData).forEach(key => updateData[key as keyof typeof updateData] === undefined && delete updateData[key as keyof typeof updateData]);

    transaction.update(appointmentRef, updateData);
  });

  if (!oldBookingData) return;
  const ob = oldBookingData as Booking;

  const newDateStr = data.date ? format(new Date(data.date), 'yyyy-MM-dd') : ob.appointmentDate;
  const newTime = data.time || ob.appointmentTime;
  const newOperatorId = data.operatorId || ob.operatorId;

  // Check if the original slot was freed up by the update
  const slotFreed = newDateStr !== ob.appointmentDate ||
                    newTime !== ob.appointmentTime ||
                    newOperatorId !== ob.operatorId;

  // --- SLOT FREED NOTIFICATION LOGIC ---
  if (slotFreed) {
      const q = query(
        slotNotificationsCollection,
        where('status', '==', 'active'),
        where('operatorId', '==', ob.operatorId),
        where('notificationDate', '==', ob.appointmentDate),
        where('notificationTime', '==', ob.appointmentTime)
      );
      const notificationsSnapshot = await getDocs(q);

      if (!notificationsSnapshot.empty) {
        const batch = writeBatch(db);
        notificationsSnapshot.forEach(notificationDoc => {
          const notificationData = notificationDoc.data();
          // Create a document in `freed_slots` for the mobile app to listen to
          const freedSlotDocRef = doc(collection(db, 'freed_slots'));
          batch.set(freedSlotDocRef, {
            userIdToNotify: notificationData.userId,
            freedDate: ob.appointmentDate,
            freedTime: ob.appointmentTime,
            operatorId: ob.operatorId,
            createdAt: serverTimestamp()
          });
          // Mark the slot_notification as sent to prevent re-sending
          batch.update(notificationDoc.ref, { status: 'sent' });
        });
        await batch.commit();
      }
  }

  // --- USER NOTIFICATION: APPOINTMENT UPDATED ---
  const userIdToNotify = ob.userId as string | undefined;
  const anyFieldChanged =
    slotFreed ||
    (typeof data.status !== 'undefined' && data.status !== ob.status) ||
    (typeof data.serviceId !== 'undefined' && data.serviceId !== ob.serviceId) ||
    (typeof data.customerName !== 'undefined' && data.customerName !== ob.userName) ||
    (typeof data.customerPhone !== 'undefined' && data.customerPhone !== ob.userPhone) ||
    (typeof data.customerEmail !== 'undefined' && data.customerEmail !== ob.userEmail);

  // User notification handled by backend Cloud Functions (onAppointmentUpdated)
  // No client-side notification to avoid duplication
};



// Delete an appointment and trigger notifications
export const deleteAppointment = async (appointmentId: string) => {
  const appointmentRef = doc(db, 'bookings', appointmentId);

  let bookingData: Booking | null = null;
  await runTransaction(db, async (transaction) => {
    const bookingDoc = await transaction.get(appointmentRef);
    if (!bookingDoc.exists()) {
      throw new Error("Appointment to delete not found.");
    }
    bookingData = bookingDoc.data() as Booking;
    transaction.delete(appointmentRef);
  });

  if (!bookingData) return;
  const bd = bookingData as Booking; // narrow for TS

  // ⚠️ NUOVO: Se è una prenotazione primaria, cancella anche i placeholder collegati
  if (bd.isPrimary !== false && !bd.isPlaceholder) {
    try {
      // Trova tutti i placeholder collegati a questa prenotazione
      const placeholdersQuery = query(
        bookingsCollection,
        where('linkedToSlot', '==', bd.appointmentTime),
        where('appointmentDate', '==', bd.appointmentDate),
        where('operatorId', '==', bd.operatorId),
        where('isPlaceholder', '==', true)
      );
      
      const placeholdersSnapshot = await getDocs(placeholdersQuery);
      
      // Cancella tutti i placeholder in batch
      if (!placeholdersSnapshot.empty) {
        const batch = writeBatch(db);
        placeholdersSnapshot.docs.forEach(doc => {
          batch.delete(doc.ref);
        });
        await batch.commit();
        console.log(`🗑️ Cancellati ${placeholdersSnapshot.size} placeholder collegati alla prenotazione ${appointmentId}`);
      }
    } catch (error) {
      console.error('❌ Errore cancellazione placeholder:', error);
      // Non bloccare la cancellazione principale se fallisce la cancellazione placeholder
    }
  }

  // Slot freed notifications and user notifications are handled by backend Cloud Functions (onAppointmentDeleted).
  // No client-side emission to avoid duplication.
};



// Get all users and their loyalty points
// Loyalty feature removed: getAllLoyaltyPointsWithUserDetails deleted


// Adjust loyalty points for a user by setting a new total
// Loyalty feature removed: adjustLoyaltyPoints deleted


// Mark service as complete and assign a loyalty point
// Loyalty feature removed: completeServiceAndAssignPoint deleted


// Mark a web booking as complete without assigning points
export const completeWebBooking = async (bookingId: string): Promise<void> => {
    const bookingDocRef = doc(db, 'bookings', bookingId);
    const snap = await getDoc(bookingDocRef);
    let bookingData: Booking | null = null;
    if (snap.exists()) {
      bookingData = snap.data() as Booking;
    }
    await updateDoc(bookingDocRef, {
        status: 'completed',
        updatedAt: serverTimestamp()
    });
    // User notification handled by backend Cloud Functions (onAppointmentCompleted)
};

// Get barber delays for today
export const getBarberDelaysForToday = async (): Promise<BarberDelay[]> => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const q = query(barberDelaysCollection, where("date", "==", todayStr));

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BarberDelay));
};

// Set a new delay for a barber for today, and send notifications
export const setBarberDelay = async (barberId: string, delayMinutes: number): Promise<void> => {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const delayDocId = `${barberId}-${todayStr}`;
  const delayDocRef = doc(barberDelaysCollection, delayDocId);

  const delayDocSnap = await getDoc(delayDocRef);
  const currentDelayData = delayDocSnap.exists() ? delayDocSnap.data() as BarberDelay : null;

  // Do nothing if the delay value hasn't actually changed
  if (currentDelayData && currentDelayData.delayMinutes === delayMinutes) {
    return;
  }

  const barbers = await getBarbers();
  const barber = barbers.find(b => b.id === barberId);

  const delayData: Omit<BarberDelay, 'id'> = {
    barberId: barberId,
    barberName: barber?.name || 'Sconosciuto',
    date: todayStr,
    delayMinutes: delayMinutes,
    notifySent: false, // Reset notification status on change
    updatedAt: serverTimestamp(),
  };

  // Find all appointments for the barber for today that are not completed or cancelled
  const appointmentsQuery = query(
    bookingsCollection,
    where("operatorId", "==", barberId),
    where("appointmentDate", "==", todayStr),
    where("status", "in", ["confirmed", "pending"])
  );
  const appointmentsSnapshot = await getDocs(appointmentsQuery);
  const affectedUsers = appointmentsSnapshot.docs
    .map(doc => doc.data() as Booking)
    .filter(booking => booking.userId); // Only notify registered users

  const batch = writeBatch(db);

  // Send notifications to all affected users
  if (affectedUsers.length > 0) {
    let title: string;
    let message: string;

    if (delayMinutes > 0) {
      title = "Ritardo Operatore";
      message = `${barber?.name} ha un ritardo di circa ${delayMinutes} minuti. Ci scusiamo per l'inconveniente.`;
    } else if (delayMinutes < 0) {
      const advance = Math.abs(delayMinutes);
      title = "Anticipo Operatore";
      message = `${barber?.name} è in anticipo di circa ${advance} minuti. Se preferisci, puoi presentarti leggermente prima.`;
    } else {
      title = "Aggiornamento Orario";
      message = `L'orario dell'operatore ${barber?.name} è tornato regolare.`;
    }

    for (const booking of affectedUsers) {
      const userNotificationRef = doc(collection(db, 'user_notifications'));
      batch.set(userNotificationRef, {
        userId: booking.userId,
        type: 'info',
        title: title,
        message: message,
        isRead: false,
        createdAt: serverTimestamp()
      });
    }
  }

  // Update the delay document itself
  // Mark as notified so this block doesn't run again for the same delay value
  delayData.notifySent = true;
  batch.set(delayDocRef, delayData, { merge: true });

  // Commit all writes to Firestore
  await batch.commit();
};


// Get all services from Firestore
export const getServices = async (): Promise<Service[]> => {
    const querySnapshot = await getDocs(servicesCollection);
    if (querySnapshot.empty) {
        return [];
    }
    // Note: We are not storing icons in Firestore. They will be added back in the UI layer.
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service));
};

// Get all barbers from Firestore
export const getBarbers = async (): Promise<Barber[]> => {
    const querySnapshot = await getDocs(barbersCollection);
    if (querySnapshot.empty) {
        return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Barber));
};

// Get all active slot notifications
export const getActiveSlotNotifications = async (): Promise<SlotNotification[]> => {
    const q = query(slotNotificationsCollection, where('status', '==', 'active'));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SlotNotification));
};

// Function to check for conflicting bookings before setting unavailability
const checkForConflictingBookings = async (operatorId: string, period: UnavailabilityPeriod) => {
    // 1. Fetch all bookings for the operator. This query is simple and needs no special index.
    const bookingsQuery = query(bookingsCollection, where('operatorId', '==', operatorId));
    const bookingsSnapshot = await getDocs(bookingsQuery);

    if (bookingsSnapshot.empty) {
        return false; // No bookings for this operator, so no conflicts.
    }

    const unavailabilityStartDate = startOfDay(parseISO(period.start));
    const unavailabilityEndDate = endOfDay(parseISO(period.end));

    // 2. Filter the bookings manually in the backend.
    const conflictingBookings = bookingsSnapshot.docs.filter(doc => {
        const booking = doc.data() as Booking;
        const bookingDate = parseISO(booking.appointmentDate);

        // Ignore bookings that are not active
        if (booking.status !== 'confirmed' && booking.status !== 'pending') {
            return false;
        }

        // Check if the booking date falls within the unavailability period
        const isDateInUnavailabilityRange = isWithinInterval(bookingDate, {
            start: unavailabilityStartDate,
            end: unavailabilityEndDate,
        });

        if (!isDateInUnavailabilityRange) {
            return false;
        }

        // If the date is in range, check time if specified
        if (period.startTime && period.endTime) {
            const bookingTime = booking.appointmentTime; // "HH:MM"
            return bookingTime >= period.startTime && bookingTime < period.endTime;
        }

        // If no time is specified, any booking on that day is a conflict
        return true;
    });

    return conflictingBookings.length > 0;
};

// ⚠️ NUOVO: Funzione che restituisce i conflitti invece di solo un booleano
export const getConflictingBookingsForUnavailability = async (
  operatorId: string, 
  period: UnavailabilityPeriod
): Promise<Booking[]> => {
    const bookingsQuery = query(bookingsCollection, where('operatorId', '==', operatorId));
    const bookingsSnapshot = await getDocs(bookingsQuery);

    if (bookingsSnapshot.empty) {
        return [];
    }

    const unavailabilityStartDate = startOfDay(parseISO(period.start));
    const unavailabilityEndDate = endOfDay(parseISO(period.end));

    const conflictingBookings = bookingsSnapshot.docs
        .filter(doc => {
            const booking = doc.data() as Booking;
            const bookingDate = parseISO(booking.appointmentDate);

            if (booking.status !== 'confirmed' && booking.status !== 'pending') {
                return false;
            }

            const isDateInUnavailabilityRange = isWithinInterval(bookingDate, {
                start: unavailabilityStartDate,
                end: unavailabilityEndDate,
            });

            if (!isDateInUnavailabilityRange) {
                return false;
            }

            if (period.startTime && period.endTime) {
                const bookingTime = booking.appointmentTime;
                return bookingTime >= period.startTime && bookingTime < period.endTime;
            }

            return true;
        })
        .map(doc => ({ id: doc.id, ...doc.data() } as Booking));

    return conflictingBookings;
};



// Update unavailability for a specific barber
export const updateBarberUnavailability = async (
  operatorId: string,
  unavailabilityPeriod: UnavailabilityPeriod,
  action: 'add' | 'remove' | 'edit'
): Promise<void> => {
  const barberRef = doc(barbersCollection, operatorId);

  // Clean the object from any undefined values before sending to Firestore
  const periodData = { ...unavailabilityPeriod };
  Object.keys(periodData).forEach(key => {
    const K = key as keyof UnavailabilityPeriod;
    if (periodData[K] === undefined || periodData[K] === null || periodData[K] === '') {
      delete periodData[K];
    }
  });


  if (action === 'add' || action === 'edit') {
    // Before adding or editing, check for conflicting appointments
    const hasConflicts = await checkForConflictingBookings(operatorId, periodData);
    if (hasConflicts) {
      throw new Error("Impossibile impostare l'indisponibilità. Sono presenti appuntamenti confermati o in attesa in questo periodo. Si prega di spostarli o cancellarli prima.");
    }
  }


  if (action === 'add') {
    await updateDoc(barberRef, {
      unavailability: arrayUnion(periodData)
    });
  } else {
    const barberSnap = await getDoc(barberRef);
    if (!barberSnap.exists()) {
      throw new Error("Barber not found!");
    }
    
    const barberData = barberSnap.data() as Barber;
    const currentUnavailability = barberData.unavailability || [];

    if (action === 'remove') {
      const updatedUnavailability = currentUnavailability.filter(p => p.id !== periodData.id);
      await updateDoc(barberRef, { unavailability: updatedUnavailability });
    } else if (action === 'edit') {
      const updatedUnavailability = currentUnavailability.map(p =>
        p.id === periodData.id ? periodData : p
      );
      await updateDoc(barberRef, { unavailability: updatedUnavailability });
    }
  }
};


// Marks all past-due appointments as 'completed'
export const completePastAndOverdueAppointments = async (): Promise<number> => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const cutoffTimeStr = format(addMinutes(now, -10), 'HH:mm'); // anything earlier than or equal to this is overdue

    // 1) Appointments strictly before today
    const pastQuery = query(
        bookingsCollection,
        where('appointmentDate', '<', todayStr),
        where('status', 'in', ['confirmed', 'pending'])
    );
    const pastSnapshot = await getDocs(pastQuery);

    // 2) Today's appointments that are older than 10 minutes
    const todayQuery = query(
        bookingsCollection,
        where('appointmentDate', '==', todayStr),
        where('status', 'in', ['confirmed', 'pending'])
    );
    const todaySnapshot = await getDocs(todayQuery);

    // Filter today's to only those with time <= cutoff (string compare is fine for HH:mm)
    const overdueTodayDocs = todaySnapshot.docs.filter(d => {
        const data = d.data() as Booking;
        return typeof data.appointmentTime === 'string' && data.appointmentTime <= cutoffTimeStr;
    });

    const totalToUpdate = pastSnapshot.size + overdueTodayDocs.length;
    if (totalToUpdate === 0) return 0;

    const batch = writeBatch(db);
    pastSnapshot.forEach(docSnap => {
        batch.update(docSnap.ref, { status: 'completed', updatedAt: serverTimestamp() });
    });
    overdueTodayDocs.forEach(docSnap => {
        batch.update(docSnap.ref, { status: 'completed', updatedAt: serverTimestamp() });
    });

    await batch.commit();
    return totalToUpdate;
};


// Get all registered users and calculate days since last completed appointment
export const getRegisteredUsersWithLastAppointment = async (): Promise<UserWithLastAppointment[]> => {
  const usersSnapshot = await getDocs(usersCollection);
  if (usersSnapshot.empty) {
    return [];
  }
  
  // Fetch all completed appointments at once
  const allAppointmentsSnapshot = await getDocs(
    query(
      bookingsCollection, 
      where('status', '==', 'completed'), 
      orderBy('appointmentDate', 'desc')
    )
  );
  
  // Create a map of appointments by userId for efficient lookup
  const appointmentsByUser = new Map<string, any[]>();
  allAppointmentsSnapshot.forEach(doc => {
    const apt = doc.data();
    if (apt.userId) {
      if (!appointmentsByUser.has(apt.userId)) {
        appointmentsByUser.set(apt.userId, []);
      }
      appointmentsByUser.get(apt.userId)!.push(apt);
    }
  });


  const usersWithLastAppointment: UserWithLastAppointment[] = usersSnapshot.docs.map(doc => {
    const user = { id: doc.id, ...doc.data() } as User;
    // The user's UID from Auth is stored in the 'uid' field of the user document
    const userAuthId = user.uid; 
    const userAppointments = appointmentsByUser.get(userAuthId) || [];
    
    let daysSinceLastAppointment: number | undefined = undefined;
    
    // Appointments are already sorted descending by date from the query
    if (userAppointments.length > 0) {
      const lastAppointmentDate = parseISO(userAppointments[0].appointmentDate);
      daysSinceLastAppointment = differenceInDays(new Date(), lastAppointmentDate);
    }
    
    return {
      ...user,
      daysSinceLastAppointment,
    };
  });
  
  return usersWithLastAppointment;
};

// ---------------------------
// Slot Notifications (Client)
// ---------------------------
// Allow users to register/cancel a watch for a specific operator/date/time.
// This feeds the existing freed_slots emission logic in updateAppointment/deleteAppointment.

export const createSlotNotification = async (params: {
  userId: string;
  operatorId: string;
  notificationDate: string; // YYYY-MM-DD
  notificationTime: string; // HH:mm
}): Promise<string> => {
  const docRef = await addDoc(slotNotificationsCollection, {
    userId: params.userId,
    operatorId: params.operatorId,
    notificationDate: params.notificationDate,
    notificationTime: params.notificationTime,
    status: 'active',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

export const getUserSlotNotifications = async (userId: string): Promise<SlotNotification[]> => {
  const q = query(
    slotNotificationsCollection,
    where('userId', '==', userId),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  if (snap.empty) return [];
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as SlotNotification));
};

export const cancelSlotNotification = async (watchId: string): Promise<void> => {
  // Firestore rules enforce that only the owner (request.auth.uid == resource.data.userId) can delete
  const ref = doc(slotNotificationsCollection, watchId);
  await deleteDoc(ref);
};

export const cancelUserSlotNotificationByDetails = async (params: {
  userId: string;
  operatorId: string;
  notificationDate: string; // YYYY-MM-DD
  notificationTime: string; // HH:mm
}): Promise<number> => {
  const q = query(
    slotNotificationsCollection,
    where('userId', '==', params.userId),
    where('operatorId', '==', params.operatorId),
    where('notificationDate', '==', params.notificationDate),
    where('notificationTime', '==', params.notificationTime),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  if (snap.empty) return 0;
  const batch = writeBatch(db);
  snap.forEach(d => batch.delete(d.ref));
  await batch.commit();
  return snap.size;
};

// --------------------------------------------------------------------
// PRD-compliant Slot Watchers (deterministic ID, status=pending)
// These are new helpers that DO NOT modify legacy behavior above.
// Frontend should use these to create/cancel watchers for freed slots.
// --------------------------------------------------------------------

/**
 * Build deterministic watcher ID to avoid duplicates.
 * Format: `${userId}_${operatorId}_${appointmentDate}_${appointmentTime}`
 */
export function buildSlotWatcherId(params: {
  userId: string;
  operatorId: string;
  appointmentDate: string; // YYYY-MM-DD (Europe/Rome normalized in UI)
  appointmentTime: string; // HH:mm 24h
}) {
  const { userId, operatorId, appointmentDate, appointmentTime } = params;
  return `${userId}_${operatorId}_${appointmentDate}_${appointmentTime}`;
}

/**
 * Create (or confirm) a slot watcher document with status=pending.
 * If it already exists, it returns existing=true and does not overwrite status
 * other than ensuring required fields are present.
 */
export async function upsertSlotWatcher(params: {
  userId: string;
  operatorId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  serviceId?: string | null;
  operatorName?: string | null;
  serviceName?: string | null;
}): Promise<{ id: string; existed: boolean }> {
  const { userId, operatorId, appointmentDate, appointmentTime, serviceId = null, operatorName = null, serviceName = null } = params;
  const id = buildSlotWatcherId({ userId, operatorId, appointmentDate, appointmentTime });
  const ref = doc(slotNotificationsCollection, id);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    // Ensure required fields are present; do not flip sent/canceled back to pending here
    await setDoc(
      ref,
      {
        userId,
        operatorId,
        appointmentDate,
        appointmentTime,
        serviceId,
        operatorName,
        serviceName,
        // keep existing status; only set if missing
        status: (snap.data() as any)?.status || 'pending',
        createdAt: (snap.data() as any)?.createdAt || serverTimestamp(),
      },
      { merge: true }
    );
    return { id, existed: true };
  }

  await setDoc(ref, {
    userId,
    operatorId,
    appointmentDate,
    appointmentTime,
    serviceId,
    operatorName,
    serviceName,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  return { id, existed: false };
}

/**
 * Cancel a watcher by deterministic ID. Firestore rules must ensure ownership.
 */
export async function cancelSlotWatcherById(id: string): Promise<void> {
  const ref = doc(slotNotificationsCollection, id);
  await deleteDoc(ref);
}