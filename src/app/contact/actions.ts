'use server';

import * as z from 'zod';
import React from 'react';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const CONTACT_RECIPIENT = process.env.CONTACT_RECIPIENT_EMAIL || 'barbertagliocorto@gmail.com';

const contactFormSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  message: z.string(),
});

export async function sendContactMessage(formData: z.infer<typeof contactFormSchema>) {
  const parsedData = contactFormSchema.safeParse(formData);

  if (!parsedData.success) {
    return { success: false, error: 'Dati del modulo non validi.' };
  }

  const { name, email, message } = parsedData.data;

  try {
     const { data, error } = await resend.emails.send({
      from: 'Modulo Contatti <noreply@artboundless.com>',
      to: [CONTACT_RECIPIENT], // Destinatario configurabile
      reply_to: email,
      subject: `Nuovo Messaggio da ${name} - Modulo Contatti`,
      html: `<p>Hai ricevuto un nuovo messaggio da <strong>${name}</strong> (${email}):</p><p>${message}</p>`,
    });

     if (error) {
      console.error('Resend Error:', error);
      return { success: false, error: 'Errore durante l\'invio dell\'email.' };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Email Sending Error:', error);
    return { success: false, error: 'Si è verificato un errore sconosciuto.' };
  }
}
