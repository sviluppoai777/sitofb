import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../../firebase';
import { sendPasswordResetEmail } from 'firebase/auth';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email è richiesta' },
        { status: 400 }
      );
    }

    // Send password reset email
    await sendPasswordResetEmail(auth, email);

    return NextResponse.json(
      { success: true, message: `Email di reset inviata a ${email}` },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error sending password reset email:', error);
    
    // Handle specific Firebase errors
    let errorMessage = 'Impossibile inviare l\'email di reset';
    
    if (error.code === 'auth/user-not-found') {
      errorMessage = 'Utente non trovato';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Email non valida';
    } else if (error.code === 'auth/too-many-requests') {
      errorMessage = 'Troppi tentativi. Riprova più tardi';
    }

    return NextResponse.json(
      { error: errorMessage, details: error.message },
      { status: 500 }
    );
  }
}
