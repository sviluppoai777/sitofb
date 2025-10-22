import { getApps, initializeApp, cert, App, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

let adminApp: App | undefined;

export function getAdminApp() {
  if (!getApps().length) {
    // Prova diverse strategie di inizializzazione in ordine di priorità
    
    // 1. Variabili d'ambiente esplicite (sviluppo locale o configurazione custom)
    if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
      console.log('Initializing Firebase Admin with environment variables');
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
        })
      });
    } 
    // 2. Application Default Credentials (produzione su Firebase/GCP)
    else if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GCLOUD_PROJECT) {
      console.log('Initializing Firebase Admin with Application Default Credentials');
      adminApp = initializeApp({
        credential: applicationDefault()
      });
    }
    // 3. Fallback a serviceaccount.json (solo sviluppo locale)
    else {
      try {
        console.log('Initializing Firebase Admin with serviceaccount.json');
        const serviceAccount = require('../../../serviceaccount.json');
        adminApp = initializeApp({
          credential: cert(serviceAccount as any)
        });
      } catch (e) {
        console.error('Failed to load serviceaccount.json:', e);
        throw new Error('Firebase Admin SDK non configurato. Aggiungi FIREBASE_PRIVATE_KEY e FIREBASE_CLIENT_EMAIL alle variabili d\'ambiente o assicurati che serviceaccount.json esista.');
      }
    }
  }
  return adminApp || getApps()[0]; 
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export const adminDb = getFirestore(getAdminApp());
