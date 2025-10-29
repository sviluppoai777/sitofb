// verify-admin-email.ts
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { config } from 'dotenv';
import { resolve } from 'path';

// Carica variabili d'ambiente da .env.local
config({ path: resolve(process.cwd(), '.env.local') });

// Validazione variabili d'ambiente
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.error('❌ Errore: Variabili d\'ambiente mancanti!');
  process.exit(1);
}

// Initialize Admin SDK
if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    } as any),
  });
}

async function verifyAdminEmail() {
  const email = 'fb@beauty.ad'; // Email dell'admin
  
  try {
    console.log(`🔍 Cerco utente con email: ${email}`);
    
    // Trova l'utente per email
    const user = await getAuth().getUserByEmail(email);
    
    console.log(`✓ Utente trovato: ${user.uid}`);
    console.log(`  Email verificata: ${user.emailVerified ? '✓ Sì' : '✗ No'}`);
    
    if (user.emailVerified) {
      console.log('✅ L\'email è già verificata!');
      return;
    }
    
    // Marca l'email come verificata
    await getAuth().updateUser(user.uid, {
      emailVerified: true
    });
    
    console.log('✅ Email marcata come verificata!');
    console.log('\nOra puoi configurare il 2FA per questo utente.');
    
  } catch (error: any) {
    console.error('❌ Errore:', error.message);
    process.exit(1);
  }
}

verifyAdminEmail();
