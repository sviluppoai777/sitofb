import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('QR Scan request body:', body);
    
    const { token, userId } = body;

    if (!token) {
      console.log('Missing token');
      return NextResponse.json({ 
        error: 'Token QR mancante',
        details: 'Il QR code non contiene un token valido'
      }, { status: 400 });
    }

    if (!userId) {
      console.log('Missing userId');
      return NextResponse.json({ 
        error: 'Utente non autenticato',
        details: 'Devi effettuare il login per scansionare il QR'
      }, { status: 400 });
    }

    console.log('Scanning QR with token:', token, 'for user:', userId);

    // Recupera sessione QR
    const qrSessionDoc = await adminDb.collection('qrCodeSessions').doc(token).get();
    console.log('QR Session exists:', qrSessionDoc.exists);

    if (!qrSessionDoc.exists) {
      console.log('QR session not found for token:', token);
      return NextResponse.json({ 
        error: 'QR non valido',
        details: 'Il QR code è scaduto o non è più valido. Richiedi un nuovo QR.'
      }, { status: 400 });
    }

    const qrSession = qrSessionDoc.data()!;
    console.log('QR Session data:', qrSession);

    // Verifica scadenza
    const now = new Date();
    const expiresAt = qrSession.expiresAt.toDate();
    console.log('Checking expiry:', { now: now.toISOString(), expiresAt: expiresAt.toISOString() });
    
    if (now > expiresAt) {
      console.log('QR expired');
      await adminDb.collection('qrCodeSessions').doc(token).delete();
      return NextResponse.json({ 
        error: 'QR scaduto',
        details: 'Il QR code è scaduto. Richiedi un nuovo QR al barbiere.'
      }, { status: 400 });
    }

    // Verifica che il QR non sia già stato usato
    if (qrSession.used) {
      console.log('QR already used');
      return NextResponse.json({ 
        error: 'QR già utilizzato',
        details: 'Questo QR code è già stato scansionato. Il punto fedeltà è già stato assegnato.'
      }, { status: 400 });
    }

    // VERIFICA MATCH UTENTE (fondamentale per sicurezza!)
    console.log('Checking user match:', { requestUserId: userId, qrUserId: qrSession.userId });
    if (userId !== qrSession.userId) {
      console.log('User ID mismatch!');
      return NextResponse.json({ 
        error: 'QR non valido per questo utente',
        details: 'Questo QR code appartiene a un altro utente. Assicurati di essere loggato con l\'account corretto.'
      }, { status: 403 });
    }

    console.log('All checks passed, processing transaction...');

    // Esegui transazione atomica
    const result = await adminDb.runTransaction(async (transaction) => {
      // Verifica appuntamento
      const appointmentRef = adminDb.collection('bookings').doc(qrSession.appointmentId);
      const appointmentSnap = await transaction.get(appointmentRef);

      if (!appointmentSnap.exists) {
        throw new Error('Appuntamento non trovato');
      }

      const appointment = appointmentSnap.data()!;

      if (appointment.loyaltyPointClaimed) {
        throw new Error('Punto fedeltà già rivendicato');
      }

      if (appointment.userId !== userId) {
        throw new Error('Appuntamento non appartiene a questo utente');
      }

      // Segna appuntamento come utilizzato
      transaction.update(appointmentRef, {
        loyaltyPointClaimed: true,
        loyaltyClaimedAt: FieldValue.serverTimestamp()
      });

      // Ottieni o crea account fedeltà
      const loyaltyRef = adminDb.collection('loyaltyPoints').doc(userId);
      const loyaltySnap = await transaction.get(loyaltyRef);

      let currentPoints = 0;
      let currentTotalEarned = 0;
      let currentHistory: any[] = [];

      if (loyaltySnap.exists) {
        const loyaltyData = loyaltySnap.data()!;
        currentPoints = loyaltyData.points || 0;
        currentTotalEarned = loyaltyData.totalEarned || 0;
        currentHistory = loyaltyData.history || [];
      }

      // Crea transazione fedeltà
      const loyaltyTransaction = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'qr_checkin',
        points: 1,
        reason: 'Check-in QR completato',
        appointmentId: qrSession.appointmentId,
        createdAt: new Date(),
        qrToken: token
      };

      const newPoints = currentPoints + 1;
      const newTotalEarned = currentTotalEarned + 1;

      // Calcola tier
      let tier: 'bronze' | 'silver' | 'gold' | 'platinum' = 'bronze';
      if (newPoints >= 500) tier = 'platinum';
      else if (newPoints >= 300) tier = 'gold';
      else if (newPoints >= 100) tier = 'silver';

      // Aggiorna o crea account fedeltà
      if (loyaltySnap.exists) {
        transaction.update(loyaltyRef, {
          points: newPoints,
          totalEarned: newTotalEarned,
          tier,
          lastUpdated: FieldValue.serverTimestamp(),
          history: FieldValue.arrayUnion(loyaltyTransaction)
        });
      } else {
        transaction.set(loyaltyRef, {
          customerName: appointment.userName,
          customerEmail: appointment.userEmail,
          customerPhone: appointment.userPhone,
          points: newPoints,
          totalEarned: newTotalEarned,
          totalRedeemed: 0,
          tier,
          lastUpdated: FieldValue.serverTimestamp(),
          history: [loyaltyTransaction]
        });
      }

      // Segna QR come usato
      const qrRef = adminDb.collection('qrCodeSessions').doc(token);
      transaction.update(qrRef, {
        used: true
      });

      return { newPoints, tier };
    });

    // NON eliminare subito - lascia che il listener rilevi il cambiamento
    // La sessione verrà eliminata automaticamente dopo qualche secondo
    setTimeout(async () => {
      try {
        await adminDb.collection('qrCodeSessions').doc(token).delete();
        console.log('QR session deleted after delay');
      } catch (err) {
        console.error('Error deleting QR session:', err);
      }
    }, 5000); // 5 secondi di ritardo

    console.log('Transaction completed successfully:', result);

    return NextResponse.json({
      success: true,
      message: 'Punto fedeltà assegnato!',
      totalPoints: result.newPoints,
      tier: result.tier
    });

  } catch (error: any) {
    console.error('Error scanning QR:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.json({ 
      error: error.message || 'Errore interno del server',
      details: error.toString()
    }, { status: 500 });
  }
}
