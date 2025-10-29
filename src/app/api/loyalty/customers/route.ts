import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';

export async function GET(req: NextRequest) {
  try {
    console.log('Fetching all FB Coins customers');

    // 1. Ottieni tutti i clienti con saldo coins
    const coinsBalanceRef = adminDb.collection('customer_coins_balance');
    const coinsSnapshot = await coinsBalanceRef.get();

    const customersMap = new Map();

    // Aggiungi clienti con FBCoins
    coinsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      customersMap.set(doc.id, {
        customerId: doc.id,
        customerName: data.customerName || '',
        customerEmail: data.customerEmail || '',
        customerPhone: data.customerPhone || '',
        totalCoins: data.totalCoins || 0,
        availableCoins: data.availableCoins || 0,
        lockedCoins: data.lockedCoins || 0,
        tier: data.tier || 'bronze',
        lastUpdated: data.lastUpdated,
        createdAt: data.createdAt
      });
    });

    // 2. Ottieni tutti gli utenti unici dagli appuntamenti
    const bookingsSnapshot = await adminDb.collection('bookings').get();
    
    bookingsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      const userId = data.userId;
      
      // Se l'utente non è già nella mappa (non ha FBCoins), aggiungilo con 0 coins
      if (userId && !customersMap.has(userId)) {
        customersMap.set(userId, {
          customerId: userId,
          customerName: data.userName || '',
          customerEmail: data.userEmail || '',
          customerPhone: data.userPhone || '',
          totalCoins: 0,
          availableCoins: 0,
          lockedCoins: 0,
          tier: 'bronze',
          lastUpdated: null,
          createdAt: data.createdAt || null
        });
      }
    });

    // 3. Converti la mappa in array e ordina per totalCoins
    const customers = Array.from(customersMap.values())
      .sort((a, b) => b.totalCoins - a.totalCoins);

    console.log(`Found ${customers.length} total customers (${coinsSnapshot.size} with coins, ${customers.length - coinsSnapshot.size} with 0 coins)`);

    return NextResponse.json({
      success: true,
      customers
    });

  } catch (error: any) {
    console.error('Error fetching FB Coins customers:', error);
    return NextResponse.json({
      error: error.message || 'Errore interno del server',
      details: error.toString()
    }, { status: 500 });
  }
}
