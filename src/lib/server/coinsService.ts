import { adminDb } from './firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Configurazione FB Coins
 */
export const COINS_CONFIG = {
  COINS_PER_VISIT: 10,           // 10 coins per visita
  EXPIRY_DAYS: 180,              // Scadenza dopo 180 giorni
  TIER_THRESHOLDS: {
    bronze: 0,
    silver: 100,
    gold: 300,
    platinum: 500
  }
};

/**
 * Calcola il tier in base ai coins totali
 */
export function calculateTier(totalCoins: number): 'bronze' | 'silver' | 'gold' | 'platinum' {
  if (totalCoins >= COINS_CONFIG.TIER_THRESHOLDS.platinum) return 'platinum';
  if (totalCoins >= COINS_CONFIG.TIER_THRESHOLDS.gold) return 'gold';
  if (totalCoins >= COINS_CONFIG.TIER_THRESHOLDS.silver) return 'silver';
  return 'bronze';
}

/**
 * Aggiunge coins per una visita completata (QR scan)
 * Gestisce:
 * - Transazione coins
 * - Aggiornamento saldo
 * - Aggiornamento leaderboard mensile
 * - Scadenza 180 giorni
 */
export async function addCoinsForVisit(
  customerId: string,
  appointmentId: string,
  customerName: string,
  customerEmail?: string,
  customerPhone?: string
): Promise<{
  coinsAdded: number;
  totalCoins: number;
  availableCoins: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  visitNumber: number;
}> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + COINS_CONFIG.EXPIRY_DAYS * 24 * 60 * 60 * 1000);
  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Esegui transazione atomica
  const result = await adminDb.runTransaction(async (transaction) => {
    // 1. Ottieni o crea saldo coins
    const balanceRef = adminDb.collection('customer_coins_balance').doc(customerId);
    const balanceSnap = await transaction.get(balanceRef);

    let currentBalance = {
      totalCoins: 0,
      availableCoins: 0,
      lockedCoins: 0,
      tier: 'bronze' as const
    };

    if (balanceSnap.exists) {
      const data = balanceSnap.data()!;
      currentBalance = {
        totalCoins: data.totalCoins || 0,
        availableCoins: data.availableCoins || 0,
        lockedCoins: data.lockedCoins || 0,
        tier: data.tier || 'bronze'
      };
    }

    // 2. Ottieni numero visita del mese corrente
    const leaderboardRef = adminDb.collection('monthly_leaderboards').doc(`${customerId}_${monthYear}`);
    const leaderboardSnap = await transaction.get(leaderboardRef);

    let visitNumber = 1;
    let currentMonthCoins = 0;

    if (leaderboardSnap.exists) {
      const data = leaderboardSnap.data()!;
      visitNumber = (data.visitsThisMonth || 0) + 1;
      currentMonthCoins = data.coinsEarnedMonth || 0;
    }

    // 3. Calcola coins da aggiungere
    const coinsToAdd = COINS_CONFIG.COINS_PER_VISIT;

    // 4. Crea transazione coins
    const transactionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const transactionRef = adminDb.collection('coins_transactions').doc(transactionId);
    
    transaction.set(transactionRef, {
      id: transactionId,
      customerId,
      type: 'earned',
      amount: coinsToAdd,
      reason: 'Check-in QR completato',
      appointmentId,
      createdAt: FieldValue.serverTimestamp() as any,
      expiresAt: expiresAt,
      visitNumber,
      monthYear
    });

    // 5. Aggiorna saldo
    const newTotalCoins = currentBalance.totalCoins + coinsToAdd;
    const newAvailableCoins = currentBalance.availableCoins + coinsToAdd;
    const newTier = calculateTier(newTotalCoins);

    if (balanceSnap.exists) {
      transaction.update(balanceRef, {
        customerName,  // Aggiorna sempre il nome per mantenere i dati sincronizzati
        customerEmail: customerEmail || '',
        customerPhone: customerPhone || '',
        totalCoins: newTotalCoins,
        availableCoins: newAvailableCoins,
        tier: newTier,
        lastUpdated: FieldValue.serverTimestamp() as any
      });
    } else {
      transaction.set(balanceRef, {
        customerId,
        customerName,
        customerEmail: customerEmail || '',
        customerPhone: customerPhone || '',
        totalCoins: newTotalCoins,
        availableCoins: newAvailableCoins,
        lockedCoins: 0,
        tier: newTier,
        lastUpdated: FieldValue.serverTimestamp() as any,
        createdAt: FieldValue.serverTimestamp() as any
      });
    }

    // 6. Aggiorna leaderboard mensile
    if (leaderboardSnap.exists) {
      transaction.update(leaderboardRef, {
        coinsEarnedMonth: currentMonthCoins + coinsToAdd,
        visitsThisMonth: visitNumber,
        lastVisitDate: FieldValue.serverTimestamp() as any
      });
    } else {
      transaction.set(leaderboardRef, {
        customerId,
        customerName,
        monthYear,
        coinsEarnedMonth: coinsToAdd,
        visitsThisMonth: visitNumber,
        prizeAwarded: null,
        prizeClaimed: false,
        lastVisitDate: FieldValue.serverTimestamp() as any,
        createdAt: FieldValue.serverTimestamp() as any
      });
    }

    return {
      coinsAdded: coinsToAdd,
      totalCoins: newTotalCoins,
      availableCoins: newAvailableCoins,
      tier: newTier,
      visitNumber
    };
  });

  return result;
}

/**
 * Ottiene il saldo coins di un cliente
 */
export async function getCustomerCoinsBalance(customerId: string): Promise<{
  totalCoins: number;
  availableCoins: number;
  lockedCoins: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
} | null> {
  const balanceRef = adminDb.collection('customer_coins_balance').doc(customerId);
  const balanceSnap = await balanceRef.get();

  if (!balanceSnap.exists) {
    return null;
  }

  const data = balanceSnap.data()!;
  return {
    totalCoins: data.totalCoins || 0,
    availableCoins: data.availableCoins || 0,
    lockedCoins: data.lockedCoins || 0,
    tier: data.tier || 'bronze'
  };
}

/**
 * Ottiene le transazioni coins di un cliente
 */
export async function getCustomerCoinsTransactions(
  customerId: string,
  limit: number = 50
): Promise<any[]> {
  const transactionsRef = adminDb
    .collection('coins_transactions')
    .where('customerId', '==', customerId)
    .orderBy('createdAt', 'desc')
    .limit(limit);

  const snapshot = await transactionsRef.get();
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
}

/**
 * Spende coins (per riscatto premi)
 */
export async function spendCoins(
  customerId: string,
  amount: number,
  reason: string
): Promise<{
  success: boolean;
  newBalance: number;
  error?: string;
}> {
  return await adminDb.runTransaction(async (transaction) => {
    const balanceRef = adminDb.collection('customer_coins_balance').doc(customerId);
    const balanceSnap = await transaction.get(balanceRef);

    if (!balanceSnap.exists) {
      return { success: false, newBalance: 0, error: 'Cliente non trovato' };
    }

    const data = balanceSnap.data()!;
    const availableCoins = data.availableCoins || 0;

    if (availableCoins < amount) {
      return { 
        success: false, 
        newBalance: availableCoins, 
        error: 'Coins insufficienti' 
      };
    }

    // Crea transazione spesa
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
    const newAvailableCoins = availableCoins - amount;
    transaction.update(balanceRef, {
      availableCoins: newAvailableCoins,
      lastUpdated: FieldValue.serverTimestamp() as any
    });

    return {
      success: true,
      newBalance: newAvailableCoins
    };
  });
}
