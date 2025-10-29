import { NextRequest } from 'next/server';
import { getAdminAuth } from './firebaseAdmin';

/**
 * Verifica che la richiesta provenga da un utente autenticato
 * @param req NextRequest
 * @returns { authenticated: true, uid: string } se autenticato, { authenticated: false, error: string } altrimenti
 */
export async function verifyAuth(req: NextRequest): Promise<
  | { authenticated: true; uid: string; email?: string }
  | { authenticated: false; error: string; status: number }
> {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!idToken) {
      return {
        authenticated: false,
        error: 'Token di autenticazione mancante',
        status: 401
      };
    }

    const decoded = await getAdminAuth().verifyIdToken(idToken);
    
    return {
      authenticated: true,
      uid: decoded.uid,
      email: decoded.email
    };
  } catch (error: any) {
    console.error('Auth verification error:', error);
    return {
      authenticated: false,
      error: 'Token non valido o scaduto',
      status: 401
    };
  }
}

/**
 * Verifica che la richiesta provenga da un admin autenticato
 * @param req NextRequest
 * @returns { authenticated: true, uid: string, isAdmin: true } se admin, { authenticated: false, error: string } altrimenti
 */
export async function verifyAdminAuth(req: NextRequest): Promise<
  | { authenticated: true; uid: string; isAdmin: true; email?: string }
  | { authenticated: false; error: string; status: number }
> {
  const authResult = await verifyAuth(req);
  
  if (!authResult.authenticated) {
    return authResult;
  }

  // Lista degli UID admin (stessa lista delle Firestore rules)
  const ADMIN_UIDS = [
    'FxiyUaTMG7T0EJmT2WjIJeXNxcv1'
  ];

  if (!ADMIN_UIDS.includes(authResult.uid)) {
    return {
      authenticated: false,
      error: 'Accesso negato: solo gli admin possono eseguire questa azione',
      status: 403
    };
  }

  return {
    authenticated: true,
    uid: authResult.uid,
    isAdmin: true,
    email: authResult.email
  };
}
