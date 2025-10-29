import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where,
  orderBy,
  Timestamp,
  increment
} from 'firebase/firestore';
import type { LoyaltyPoints, LoyaltyTransaction, LoyaltySettings } from '@/types';

const LOYALTY_COLLECTION = 'loyaltyPoints';
const LOYALTY_SETTINGS_DOC = 'settings';

// Default settings
const DEFAULT_SETTINGS: LoyaltySettings = {
  pointsPerEuro: 1, // 1 punto per ogni euro speso
  pointsPerVisit: 10, // 10 punti bonus per ogni visita
  redeemRate: 100, // 100 punti = 1 euro di sconto
  tiers: {
    bronze: { minPoints: 0, multiplier: 1 },
    silver: { minPoints: 100, multiplier: 1.2 },
    gold: { minPoints: 300, multiplier: 1.5 },
    platinum: { minPoints: 500, multiplier: 2 }
  }
};

/**
 * Get loyalty settings
 */
export async function getLoyaltySettings(): Promise<LoyaltySettings> {
  try {
    const res = await fetch('/api/loyalty/settings');
    const data = await res.json();
    
    if (data.success) {
      return data.settings as LoyaltySettings;
    }
    
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error getting loyalty settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Update loyalty settings
 */
export async function updateLoyaltySettings(settings: LoyaltySettings): Promise<void> {
  const res = await fetch('/api/loyalty/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings })
  });
  
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Failed to update settings');
  }
}

/**
 * Get customer tier based on points
 */
function getCustomerTier(points: number, settings: LoyaltySettings): 'bronze' | 'silver' | 'gold' | 'platinum' {
  if (points >= settings.tiers.platinum.minPoints) return 'platinum';
  if (points >= settings.tiers.gold.minPoints) return 'gold';
  if (points >= settings.tiers.silver.minPoints) return 'silver';
  return 'bronze';
}

/**
 * Get all loyalty customers
 */
export async function getAllLoyaltyCustomers(): Promise<LoyaltyPoints[]> {
  try {
    const res = await fetch('/api/loyalty/customers');
    const data = await res.json();
    
    if (data.success) {
      return data.customers as LoyaltyPoints[];
    }
    
    return [];
  } catch (error) {
    console.error('Error getting loyalty customers:', error);
    return [];
  }
}

/**
 * Get customer loyalty points
 */
export async function getCustomerLoyalty(userId: string): Promise<LoyaltyPoints | null> {
  const loyaltyRef = doc(db, LOYALTY_COLLECTION, userId);
  const loyaltySnap = await getDoc(loyaltyRef);
  
  if (loyaltySnap.exists()) {
    return {
      userId,
      ...loyaltySnap.data()
    } as LoyaltyPoints;
  }
  
  return null;
}

/**
 * Create or initialize customer loyalty account
 */
export async function initializeCustomerLoyalty(
  userId: string,
  customerName: string,
  customerEmail: string,
  customerPhone: string
): Promise<LoyaltyPoints> {
  const loyaltyRef = doc(db, LOYALTY_COLLECTION, userId);
  
  const newLoyalty: Omit<LoyaltyPoints, 'userId'> = {
    customerName,
    customerEmail,
    customerPhone,
    points: 0,
    totalEarned: 0,
    totalRedeemed: 0,
    tier: 'bronze',
    lastUpdated: Timestamp.now(),
    history: []
  };
  
  await setDoc(loyaltyRef, newLoyalty);
  
  return {
    userId,
    ...newLoyalty
  };
}

/**
 * Add points to customer
 */
export async function addLoyaltyPoints(
  userId: string,
  points: number,
  reason: string,
  appointmentId?: string,
  createdBy?: string
): Promise<void> {
  const loyaltyRef = doc(db, LOYALTY_COLLECTION, userId);
  const settings = await getLoyaltySettings();
  
  const transaction: LoyaltyTransaction = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'earn',
    points,
    reason,
    appointmentId,
    createdAt: Timestamp.now(),
    createdBy
  };
  
  // Get current data to update tier
  const currentData = await getCustomerLoyalty(userId);
  if (!currentData) {
    throw new Error('Customer loyalty account not found');
  }
  
  const newPoints = currentData.points + points;
  const newTier = getCustomerTier(newPoints, settings);
  
  await updateDoc(loyaltyRef, {
    points: increment(points),
    totalEarned: increment(points),
    tier: newTier,
    lastUpdated: Timestamp.now(),
    history: [...(currentData.history || []), transaction]
  });
}

/**
 * Redeem points from customer
 */
export async function redeemLoyaltyPoints(
  userId: string,
  points: number,
  reason: string,
  createdBy?: string
): Promise<void> {
  const loyaltyRef = doc(db, LOYALTY_COLLECTION, userId);
  const settings = await getLoyaltySettings();
  
  const currentData = await getCustomerLoyalty(userId);
  if (!currentData) {
    throw new Error('Customer loyalty account not found');
  }
  
  if (currentData.points < points) {
    throw new Error('Insufficient points');
  }
  
  const transaction: LoyaltyTransaction = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'redeem',
    points: -points,
    reason,
    createdAt: Timestamp.now(),
    createdBy
  };
  
  const newPoints = currentData.points - points;
  const newTier = getCustomerTier(newPoints, settings);
  
  await updateDoc(loyaltyRef, {
    points: increment(-points),
    totalRedeemed: increment(points),
    tier: newTier,
    lastUpdated: Timestamp.now(),
    history: [...(currentData.history || []), transaction]
  });
}

/**
 * Adjust points (admin only)
 */
export async function adjustLoyaltyPoints(
  userId: string,
  pointsChange: number,
  reason: string,
  createdBy: string
): Promise<void> {
  const loyaltyRef = doc(db, LOYALTY_COLLECTION, userId);
  const settings = await getLoyaltySettings();
  
  const currentData = await getCustomerLoyalty(userId);
  if (!currentData) {
    throw new Error('Customer loyalty account not found');
  }
  
  const transaction: LoyaltyTransaction = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'adjust',
    points: pointsChange,
    reason,
    createdAt: Timestamp.now(),
    createdBy
  };
  
  const newPoints = Math.max(0, currentData.points + pointsChange);
  const newTier = getCustomerTier(newPoints, settings);
  
  await updateDoc(loyaltyRef, {
    points: newPoints,
    tier: newTier,
    lastUpdated: Timestamp.now(),
    history: [...(currentData.history || []), transaction]
  });
}

/**
 * Search customers by name, email or phone
 */
export async function searchLoyaltyCustomers(searchTerm: string): Promise<LoyaltyPoints[]> {
  const allCustomers = await getAllLoyaltyCustomers();
  
  const lowerSearch = searchTerm.toLowerCase();
  return allCustomers.filter(customer => 
    customer.customerName.toLowerCase().includes(lowerSearch) ||
    customer.customerEmail.toLowerCase().includes(lowerSearch) ||
    customer.customerPhone.includes(searchTerm)
  );
}
