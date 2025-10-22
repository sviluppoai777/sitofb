import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

export async function GET(request: NextRequest) {
  try {
    const barbersCollection = collection(db, 'barbers');
    const querySnapshot = await getDocs(barbersCollection);
    
    const barbers = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    return NextResponse.json({ 
      success: true,
      barbers: barbers,
      count: barbers.length
    });

  } catch (error) {
    console.error('Errore nel controllo database:', error);
    return NextResponse.json(
      { 
        error: 'Errore nel controllo database',
        details: error instanceof Error ? error.message : 'Errore sconosciuto'
      },
      { status: 500 }
    );
  }
}
