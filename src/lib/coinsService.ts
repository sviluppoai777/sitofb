import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where,
  orderBy,
  limit,
  Timestamp
} from 'firebase/firestore';

/**
 * Interfacce FB Coins
 */
export interface CustomerCoinsBalance {
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalCoins: number;
  availableCoins: number;
  lockedCoins: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  lastUpdated: Timestamp;
  createdAt: Timestamp;
}

export interface CoinsTransaction {
  id: string;
  customerId: string;
  type: 'earned' | 'spent' | 'expired' | 'bonus';
  amount: number;
  reason: string;
  appointmentId?: string;
  createdAt: Timestamp;
  expiresAt?: Timestamp;
  visitNumber?: number;
  monthYear?: string;
}

export interface MonthlyLeaderboard {
  customerId: string;
  customerName: string;
  monthYear: string;
  coinsEarnedMonth: number;
  visitsThisMonth: number;
  prizeAwarded: number | null;
  prizeClaimed: boolean;
  lastVisitDate: Timestamp;
}

/**
 * Configurazione tier
 */
export const TIER_CONFIG = {
  bronze: { minCoins: 0, name: 'Bronzo', color: '#CD7F32' },
  silver: { minCoins: 100, name: 'Argento', color: '#C0C0C0' },
  gold: { minCoins: 300, name: 'Oro', color: '#FFD700' },
  platinum: { minCoins: 500, name: 'Platino', color: '#E5E4E2' }
};

/**
 * Ottiene il saldo coins di un cliente
 */
export async function getCustomerCoinsBalance(customerId: string): Promise<CustomerCoinsBalance | null> {
  try {
    const balanceRef = doc(db, 'customer_coins_balance', customerId);
    const balanceSnap = await getDoc(balanceRef);
    
    if (!balanceSnap.exists()) {
      return null;
    }
    
    return {
      customerId: balanceSnap.id,
      ...balanceSnap.data()
    } as CustomerCoinsBalance;
  } catch (error) {
    console.error('Error getting customer coins balance:', error);
    return null;
  }
}

/**
 * Ottiene le transazioni coins di un cliente
 */
export async function getCustomerCoinsTransactions(
  customerId: string,
  limitCount: number = 50
): Promise<CoinsTransaction[]> {
  try {
    const transactionsRef = collection(db, 'coins_transactions');
    const q = query(
      transactionsRef,
      where('customerId', '==', customerId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as CoinsTransaction));
  } catch (error) {
    console.error('Error getting customer coins transactions:', error);
    return [];
  }
}

/**
 * Ottiene tutti i clienti con saldo coins (per admin)
 */
export async function getAllCoinsCustomers(): Promise<CustomerCoinsBalance[]> {
  try {
    const res = await fetch('/api/loyalty/customers');
    const data = await res.json();
    
    if (data.success) {
      return data.customers as CustomerCoinsBalance[];
    }
    
    return [];
  } catch (error) {
    console.error('Error getting all coins customers:', error);
    return [];
  }
}

/**
 * Ottiene la leaderboard mensile
 */
export async function getMonthlyLeaderboard(monthYear?: string): Promise<MonthlyLeaderboard[]> {
  try {
    // Se non specificato, usa mese corrente
    if (!monthYear) {
      const now = new Date();
      monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    
    const leaderboardRef = collection(db, 'monthly_leaderboards');
    const q = query(
      leaderboardRef,
      where('monthYear', '==', monthYear),
      orderBy('coinsEarnedMonth', 'desc'),
      limit(10)
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      ...doc.data()
    } as MonthlyLeaderboard));
  } catch (error) {
    console.error('Error getting monthly leaderboard:', error);
    return [];
  }
}

/**
 * Calcola il tier in base ai coins totali
 */
export function calculateTier(totalCoins: number): 'bronze' | 'silver' | 'gold' | 'platinum' {
  if (totalCoins >= TIER_CONFIG.platinum.minCoins) return 'platinum';
  if (totalCoins >= TIER_CONFIG.gold.minCoins) return 'gold';
  if (totalCoins >= TIER_CONFIG.silver.minCoins) return 'silver';
  return 'bronze';
}

/**
 * Ottiene info tier
 */
export function getTierInfo(tier: 'bronze' | 'silver' | 'gold' | 'platinum') {
  return TIER_CONFIG[tier];
}

/**
 * Calcola coins mancanti per prossimo tier
 */
export function getCoinsToNextTier(totalCoins: number): { nextTier: string; coinsNeeded: number } | null {
  const currentTier = calculateTier(totalCoins);
  
  if (currentTier === 'bronze') {
    return { nextTier: 'Argento', coinsNeeded: TIER_CONFIG.silver.minCoins - totalCoins };
  } else if (currentTier === 'silver') {
    return { nextTier: 'Oro', coinsNeeded: TIER_CONFIG.gold.minCoins - totalCoins };
  } else if (currentTier === 'gold') {
    return { nextTier: 'Platino', coinsNeeded: TIER_CONFIG.platinum.minCoins - totalCoins };
  }
  
  return null; // Già al tier massimo
}

/**
 * Formatta coins con separatore migliaia
 */
export function formatCoins(coins: number): string {
  return coins.toLocaleString('it-IT');
}

/**
 * Cerca clienti per nome, email o telefono
 */
export async function searchCoinsCustomers(searchTerm: string): Promise<CustomerCoinsBalance[]> {
  const allCustomers = await getAllCoinsCustomers();
  
  const lowerSearch = searchTerm.toLowerCase();
  return allCustomers.filter(customer => 
    customer.customerName.toLowerCase().includes(lowerSearch) ||
    customer.customerEmail.toLowerCase().includes(lowerSearch) ||
    customer.customerPhone.includes(searchTerm)
  );
}

/**
 * Aggiunge FBCoins a un cliente (admin)
 */
export async function addCoins(
  customerId: string,
  amount: number,
  reason: string
): Promise<void> {
  const res = await fetch('/api/loyalty/coins/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerId, amount, reason })
  });
  
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Errore durante l\'aggiunta di FBCoins');
  }
}

/**
 * Riscatta FBCoins da un cliente (admin)
 */
export async function redeemCoins(
  customerId: string,
  amount: number,
  reason: string
): Promise<void> {
  const res = await fetch('/api/loyalty/coins/redeem', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerId, amount, reason })
  });
  
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Errore durante il riscatto di FBCoins');
  }
}

/**
 * Modifica FBCoins di un cliente (admin)
 */
export async function adjustCoins(
  customerId: string,
  amount: number,
  reason: string
): Promise<void> {
  const res = await fetch('/api/loyalty/coins/adjust', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerId, amount, reason })
  });
  
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Errore durante la modifica di FBCoins');
  }
}
