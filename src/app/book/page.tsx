import type { Metadata } from 'next';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo';
import BookPageClient from './book-client';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Prenota Appuntamento Online - Taglio Corto Barber Shop Monopoli',
  description: 'Prenota il tuo appuntamento online da Taglio Corto. Scegli servizio, barbiere e orario. Taglio capelli e barba professionale a Monopoli.',
  keywords: [
    'prenotazione online monopoli',
    'appuntamento barbiere monopoli',
    'prenota taglio capelli',
    'prenotazione barba monopoli',
    'booking online taglio corto'
  ],
  canonical: '/book'
});

export default function BookPage() {
  return <BookPageClient />;
}
