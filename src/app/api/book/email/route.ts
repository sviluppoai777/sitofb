import { NextRequest, NextResponse } from 'next/server';
import { sendBookingConfirmationEmail } from '@/app/book/actions';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { customerName, customerEmail, bookingDate, bookingTime, barberName, serviceName } = body || {};

    const result = await sendBookingConfirmationEmail({
      customerName,
      customerEmail,
      bookingDate,
      bookingTime,
      barberName,
      serviceName,
    });

    if (!result?.success) {
      return NextResponse.json({ success: false, error: result?.error || 'Email send failed' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('API email error', err);
    return NextResponse.json({ success: false, error: 'Unexpected error' }, { status: 500 });
  }
}
