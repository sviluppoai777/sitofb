import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import type { Barber, Service } from '@/types';

// Ensure this route runs on the Node.js runtime (not Edge)
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    // Barbieri con orari aggiornati
    const barbers: Omit<Barber, 'id'>[] = [
      {
        name: 'Francesco',
        services: ['serv1', 'serv2', 'serv3'],
        imageUrl: '/francesco.jpeg',
        unavailability: [],
        workingHours: {
          tuesday: { start: "12:00", end: "19:30" },
          wednesday: { start: "12:00", end: "19:30" },
          thursday: { start: "12:00", end: "19:30" },
          friday: { start: "12:00", end: "19:30" },
          saturday: { start: "07:00", end: "18:00" },
        }
      },
      {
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
      },
      {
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
      },
    ];

    // Servizi
    const services: Omit<Service, 'id'>[] = [
      {
        name: 'Taglio Capelli',
        duration: 30,
        price: 25,
        description: "Un taglio classico o moderno, su misura per te.",
      },
      {
        name: 'Modellatura Barba',
        duration: 20,
        price: 15,
        description: "Definizione e cura della barba per un look impeccabile.",
      },
      {
        name: 'Combo Taglio + Barba',
        duration: 50,
        price: 35,
        description: "Il pacchetto completo per un rinnovamento totale del look.",
      },
    ];

    // Aggiungi barbieri al database
    const barbersCollection = collection(db, 'barbers');
    for (let i = 0; i < barbers.length; i++) {
      const barberId = `op${i + 1}`;
      await setDoc(doc(barbersCollection, barberId), barbers[i], { merge: true });
    }

    // Aggiungi servizi al database
    const servicesCollection = collection(db, 'services');
    for (let i = 0; i < services.length; i++) {
      const serviceId = `serv${i + 1}`;
      await setDoc(doc(servicesCollection, serviceId), services[i], { merge: true });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Database inizializzato con successo',
      barbersAdded: barbers.length,
      servicesAdded: services.length
    });

  } catch (error: any) {
    console.error('Errore durante l\'inizializzazione del database:', error);
    const message = error?.message || 'Errore durante l\'inizializzazione del database';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

