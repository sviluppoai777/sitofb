import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';
import { verifyAdminAuth } from '@/lib/server/auth-utils';
import crypto from 'crypto';

const QR_EXPIRY_MINUTES = 1;

export async function POST(req: NextRequest) {
  try {
    // Verifica autenticazione admin
    const authResult = await verifyAdminAuth(req);
    if (!authResult.authenticated) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { appointmentId } = await req.json();
    console.log('QR Generate request for appointmentId:', appointmentId, 'by admin:', authResult.uid);

    if (!appointmentId) {
      return NextResponse.json({ error: 'appointmentId richiesto' }, { status: 400 });
    }

    // Verifica che l'appuntamento esista e non sia già stato utilizzato
    const appointmentDoc = await adminDb.collection('bookings').doc(appointmentId).get();
    console.log('Appointment exists:', appointmentDoc.exists);

    if (!appointmentDoc.exists) {
      return NextResponse.json({ error: 'Appuntamento non trovato' }, { status: 404 });
    }

    const appointment = appointmentDoc.data()!;
    console.log('Appointment data:', JSON.stringify(appointment, null, 2));

    // Verifica che l'appuntamento sia confermato (non completed, cancelled, pending)
    // Gli appuntamenti completed non devono più apparire nella lista QR
    if (appointment.status === 'cancelled') {
      return NextResponse.json({ 
        error: 'Appuntamento cancellato',
        details: 'Non è possibile generare QR per appuntamenti cancellati'
      }, { status: 400 });
    }
    
    if (appointment.status === 'pending') {
      return NextResponse.json({ 
        error: 'Appuntamento in attesa',
        details: 'L\'appuntamento deve essere confermato prima di generare il QR'
      }, { status: 400 });
    }
    
    if (appointment.status === 'completed') {
      return NextResponse.json({ 
        error: 'Appuntamento già completato',
        details: 'Questo appuntamento è già stato completato e non appare più nella lista QR'
      }, { status: 400 });
    }

    if (appointment.loyaltyPointClaimed === true) {
      return NextResponse.json({ error: 'Punto fedeltà già rivendicato' }, { status: 400 });
    }

    if (!appointment.userId) {
      return NextResponse.json({ error: 'Appuntamento senza userId (utente non registrato)' }, { status: 400 });
    }

    console.log('All checks passed, generating QR token...');

    // Genera token univoco e sicuro
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + (QR_EXPIRY_MINUTES * 60 * 1000));

    // Salva sessione QR in Firestore
    console.log('Saving QR session with token:', token);
    await adminDb.collection('qrCodeSessions').doc(token).set({
      token,
      appointmentId: appointmentId,
      userId: appointment.userId,
      userName: appointment.userName,
      barberId: appointment.operatorId || 'unknown',
      expiresAt,
      used: false,
      createdAt: new Date()
    });
    console.log('QR session saved successfully');

    // Genera dati per QR code (JSON che verrà codificato)
    const qrData = {
      token,
      type: 'loyalty_checkin',
      appointmentId
    };

    const response = {
      success: true,
      qrData: JSON.stringify(qrData),
      token,
      expiresAt: expiresAt.getTime(),
      userName: appointment.userName,
      expiryMinutes: QR_EXPIRY_MINUTES
    };

    console.log('Returning response:', response);
    return NextResponse.json(response);

  } catch (error: any) {
    console.error('Error generating QR:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.json({ 
      error: error.message || 'Errore interno del server',
      details: error.toString()
    }, { status: 500 });
  }
}
