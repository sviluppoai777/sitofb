import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';
import { verifyAuth } from '@/lib/server/auth-utils';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    // Verifica autenticazione utente
    const authResult = await verifyAuth(req);
    if (!authResult.authenticated) {
      return NextResponse.json({ 
        error: authResult.error,
        details: 'Devi effettuare il login per scansionare il QR'
      }, { status: authResult.status });
    }

    const body = await req.json();
    console.log('QR Scan request by user:', authResult.uid);
    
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

    // Verifica che l'userId nel body corrisponda all'utente autenticato
    if (userId !== authResult.uid) {
      console.log('User ID mismatch in auth:', { bodyUserId: userId, authUserId: authResult.uid });
      return NextResponse.json({ 
        error: 'Errore di autenticazione',
        details: 'L\'utente autenticato non corrisponde all\'utente richiesto'
      }, { status: 403 });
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

    // Verifica appuntamento e segna come utilizzato
    const appointmentRef = adminDb.collection('bookings').doc(qrSession.appointmentId);
    const appointmentSnap = await appointmentRef.get();

    if (!appointmentSnap.exists) {
      return NextResponse.json({ 
        error: 'Appuntamento non trovato',
        details: 'L\'appuntamento associato al QR non esiste più'
      }, { status: 404 });
    }

    const appointment = appointmentSnap.data()!;

    if (appointment.loyaltyPointClaimed) {
      return NextResponse.json({ 
        error: 'Punto fedeltà già rivendicato',
        details: 'Questo appuntamento ha già ricevuto i coins'
      }, { status: 400 });
    }

    if (appointment.userId !== userId) {
      return NextResponse.json({ 
        error: 'Appuntamento non appartiene a questo utente',
        details: 'Mismatch tra utente autenticato e appuntamento'
      }, { status: 403 });
    }

    // Importa il servizio coins
    const { addCoinsForVisit } = await import('@/lib/server/coinsService');

    // Aggiungi coins per la visita (gestisce tutto: transazione, saldo, leaderboard)
    const coinsResult = await addCoinsForVisit(
      userId,
      qrSession.appointmentId,
      appointment.userName,
      appointment.userEmail,
      appointment.userPhone
    );

    // Segna appuntamento come utilizzato
    await appointmentRef.update({
      loyaltyPointClaimed: true,
      loyaltyClaimedAt: FieldValue.serverTimestamp()
    });

    // Segna QR come usato
    await adminDb.collection('qrCodeSessions').doc(token).update({
      used: true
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

    console.log('Coins transaction completed successfully:', coinsResult);

    return NextResponse.json({
      success: true,
      message: 'FB Coins assegnati!',
      coinsAdded: coinsResult.coinsAdded,
      totalCoins: coinsResult.totalCoins,
      availableCoins: coinsResult.availableCoins,
      tier: coinsResult.tier,
      visitNumber: coinsResult.visitNumber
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
