import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, updateDoc, setDoc } from 'firebase/firestore';

export async function POST(request: NextRequest) {
  try {
    console.log('Inizio aggiornamento orari...');
    
    // Aggiorna Giuseppe (op2) con orari corretti usando setDoc per sovrascrivere
    await setDoc(doc(db, 'barbers', 'op2'), {
      name: 'Giuseppe',
      services: ['serv1', 'serv2'],
      imageUrl: '/giuseppe.jpeg',
      unavailability: [],
      workingHours: {
        tuesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        wednesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        thursday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        friday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        saturday: { start: "07:00", end: "18:00" },
      }
    });

    console.log('Giuseppe aggiornato');

    // Aggiorna Walter (op3) con orari corretti usando setDoc per sovrascrivere
    await setDoc(doc(db, 'barbers', 'op3'), {
      name: 'Walter',
      services: ['serv1', 'serv3'],
      imageUrl: '/walter.jpeg',
      unavailability: [],
      workingHours: {
        tuesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        wednesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        thursday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        friday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
        saturday: { start: "07:00", end: "18:00" },
      }
    });

    console.log('Walter aggiornato');

    return NextResponse.json({ 
      success: true, 
      message: 'Orari aggiornati correttamente nel database Firebase',
      updated: ['Giuseppe (op2)', 'Walter (op3)']
    });

  } catch (error) {
    console.error('Errore dettagliato:', error);
    return NextResponse.json(
      { 
        error: 'Errore durante l\'aggiornamento degli orari',
        details: error instanceof Error ? error.message : 'Errore sconosciuto'
      },
      { status: 500 }
    );
  }
}
