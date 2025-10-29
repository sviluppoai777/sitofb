import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/server/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const { customerId, amount, reason } = await req.json();

    if (!customerId || !amount || !reason) {
      return NextResponse.json({
        success: false,
        error: 'Parametri mancanti'
      }, { status: 400 });
    }

    if (amount <= 0) {
      return NextResponse.json({
        success: false,
        error: 'L\'importo deve essere positivo'
      }, { status: 400 });
    }

    // Esegui transazione atomica
    const result = await adminDb.runTransaction(async (transaction) => {
      const balanceRef = adminDb.collection('customer_coins_balance').doc(customerId);
      const balanceSnap = await transaction.get(balanceRef);

      if (!balanceSnap.exists) {
        throw new Error('Cliente non trovato');
      }

      const data = balanceSnap.data()!;
      const currentAvailable = data.availableCoins || 0;

      if (currentAvailable < amount) {
        throw new Error('FBCoins insufficienti');
      }

      const newAvailable = currentAvailable - amount;

      // Crea transazione
      const transactionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const transactionRef = adminDb.collection('coins_transactions').doc(transactionId);
      
      transaction.set(transactionRef, {
        id: transactionId,
        customerId,
        type: 'spent',
        amount: -amount,
        reason,
        createdAt: FieldValue.serverTimestamp() as any
      });

      // Aggiorna saldo
      transaction.update(balanceRef, {
        availableCoins: newAvailable,
        lastUpdated: FieldValue.serverTimestamp() as any
      });

      return { newAvailable };
    });

    return NextResponse.json({
      success: true,
      ...result
    });

  } catch (error: any) {
    console.error('Error redeeming coins:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Errore interno del server'
    }, { status: 500 });
  }
}
