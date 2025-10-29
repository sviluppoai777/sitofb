import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';

const DEFAULT_SETTINGS = {
  pointsPerEuro: 1,
  pointsPerVisit: 10,
  redeemRate: 100,
  tiers: {
    bronze: { minPoints: 0, multiplier: 1 },
    silver: { minPoints: 100, multiplier: 1.2 },
    gold: { minPoints: 300, multiplier: 1.5 },
    platinum: { minPoints: 500, multiplier: 2 }
  }
};

export async function GET(req: NextRequest) {
  try {
    console.log('Fetching loyalty settings');

    const settingsRef = adminDb.collection('loyaltySettings').doc('settings');
    const settingsSnap = await settingsRef.get();

    if (settingsSnap.exists) {
      return NextResponse.json({
        success: true,
        settings: settingsSnap.data()
      });
    }

    // Create default settings if not exists
    await settingsRef.set(DEFAULT_SETTINGS);
    
    return NextResponse.json({
      success: true,
      settings: DEFAULT_SETTINGS
    });

  } catch (error: any) {
    console.error('Error fetching loyalty settings:', error);
    return NextResponse.json({
      success: true,
      settings: DEFAULT_SETTINGS
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('Updating loyalty settings:', body);

    const settingsRef = adminDb.collection('loyaltySettings').doc('settings');
    await settingsRef.set(body.settings);

    return NextResponse.json({
      success: true,
      message: 'Impostazioni aggiornate con successo'
    });

  } catch (error: any) {
    console.error('Error updating loyalty settings:', error);
    return NextResponse.json({
      error: error.message || 'Errore interno del server',
      details: error.toString()
    }, { status: 500 });
  }
}
