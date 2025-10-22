import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';
import { format, addMinutes, subMinutes } from 'date-fns';
import type { Appointment } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    
    // Prendi tutti gli appuntamenti di oggi
    const snapshot = await adminDb
      .collection('bookings')
      .where('appointmentDate', '==', today)
      .get();
    
    let appointments: any[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    console.log(`Found ${appointments.length} appointments for today (${today})`);

    // Filtra solo appuntamenti confirmed con userId e punto non ancora rivendicato
    // Gli appuntamenti completed o con QR scansionato non devono apparire
    appointments = appointments.filter(apt => 
      apt.status === 'confirmed' &&
      apt.userId &&
      !apt.loyaltyPointClaimed
    );

    console.log(`After filters: ${appointments.length} appointments`);

    // Ordina per orario
    appointments = appointments.sort((a, b) => {
      const timeA = a.appointmentTime || '00:00';
      const timeB = b.appointmentTime || '00:00';
      return timeA.localeCompare(timeB);
    });

    return NextResponse.json({
      success: true,
      appointments,
      count: appointments.length
    });

  } catch (error) {
    console.error('Error fetching current appointments:', error);
    return NextResponse.json({ 
      error: 'Errore nel recupero degli appuntamenti' 
    }, { status: 500 });
  }
}
