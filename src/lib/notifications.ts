
import { db } from './firebase';
import { collection, addDoc, serverTimestamp, query, where, orderBy, getDocs } from 'firebase/firestore';

const userNotificationsCollection = collection(db, 'user_notifications');

/**
 * Creates a notification document in the `user_notifications` collection.
 * Does nothing if the userId is not provided.
 * @param params - The notification parameters.
 * @param params.userId - The ID of the user to notify.
 * @param params.type - The type of notification.
 * @param params.title - The title of the notification.
 * @param params.message - The content of the notification.
 */
export async function createUserNotification(params: {
  userId?: string;
  type: 'created' | 'updated' | 'deleted' | 'reminder' | 'info';
  title: string;
  message: string;
  source?: 'client' | 'server';
  dedupeKey?: string | null;
}) {
  const { userId, source = 'client', dedupeKey = null, ...rest } = params;
  // Only create a notification if the appointment belongs to a registered user
  if (!userId) {
    return; 
  }

  await addDoc(userNotificationsCollection, {
    userId,
    isRead: false,
    createdAt: serverTimestamp(),
    source,
    dedupeKey,
    ...rest,
  });
}

/**
 * Fetch notifications for a user and perform client-side deduplication by dedupeKey.
 * Preference: keep 'server' source over 'client' when keys collide.
 */
export async function getUserNotificationsDeduped(userId: string) {
  const q = query(
    userNotificationsCollection,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  if (snap.empty) return [];
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
  const seen = new Map<string, any>();
  const out: any[] = [];
  for (const n of items) {
    const key = n.dedupeKey || `__no_key__:${n.id}`;
    if (!seen.has(key)) {
      seen.set(key, n);
      out.push(n);
    } else {
      const current = seen.get(key);
      // Prefer server over client; otherwise keep the earliest (already in out)
      if (current?.source !== 'server' && n?.source === 'server') {
        // replace in out
        const idx = out.findIndex(x => (x.dedupeKey || `__no_key__:${x.id}`) === key);
        if (idx >= 0) out[idx] = n;
        seen.set(key, n);
      }
    }
  }
  return out;
}
