'use server';

import * as z from 'zod';
import React from 'react';
import { Resend } from 'resend';
import BookingConfirmationEmail from '@/components/emails/booking-confirmation-email';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key');

const bookingConfirmationSchema = z.object({
  customerName: z.string(),
  customerEmail: z.string().email(),
  bookingDate: z.string(),
  bookingTime: z.string(),
  barberName: z.string(),
  serviceName: z.string(),
});

export async function sendBookingConfirmationEmail(formData: z.infer<typeof bookingConfirmationSchema>) {
  const parsedData = bookingConfirmationSchema.safeParse(formData);

  if (!parsedData.success) {
    console.error('Invalid email data:', parsedData.error);
    return { success: false, error: 'Dati per l\'email non validi.' };
  }

  const { customerName, customerEmail, bookingDate, bookingTime, barberName, serviceName } = parsedData.data;

  try {
    const { data, error } = await resend.emails.send({
      from: 'Taglio Corto <noreply@artboundless.com>',
      to: [customerEmail],
      subject: 'Conferma Prenotazione - Taglio Corto',
      react: React.createElement(BookingConfirmationEmail, {
        customerName,
        bookingDate,
        bookingTime,
        barberName,
        serviceName,
      }),
    });

    if (error) {
      console.error('Resend Error:', error);
      return { success: false, error: 'Errore durante l\'invio dell\'email.' };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Email Sending Error:', error);
    return { success: false, error: 'Si è verificato un errore sconosciuto durante l\'invio dell\'email.' };
  }
}
