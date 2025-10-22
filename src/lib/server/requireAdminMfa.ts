import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminAuth } from './firebaseAdmin';

// Express-style middleware signature for reuse in API handlers
export async function requireAdminMfa(req: NextApiRequest, res: NextApiResponse, next?: () => void) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : '';
    if (!token) {
      return res.status(401).json({ error: 'Non autenticato' });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);

    const second = (decoded as any).firebase?.sign_in_second_factor;
    if (second !== 'totp') {
      return res.status(403).json({ error: 'MFA TOTP richiesto' });
    }

    // Optional: enforce admin role via custom claim
    if (!(decoded as any).isAdmin) {
      return res.status(403).json({ error: 'Accesso riservato agli amministratori' });
    }

    if (next) return next();
    // If used directly in a handler, return decoded token for convenience
    return decoded;
  } catch (err) {
    console.error('requireAdminMfa error', err);
    return res.status(401).json({ error: 'Non autenticato' });
  }
}
