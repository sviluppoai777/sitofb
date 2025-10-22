
import type { Metadata } from 'next';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo';
import ServicesPageClient from './services-client';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Servizi Barber Shop - Taglio Capelli e Barba | Taglio Corto Monopoli',
  description: 'Scopri i nostri servizi professionali: taglio capelli moderno, modellatura barba e pacchetti completi. Prenota il tuo appuntamento a Monopoli.',
  keywords: [
    'servizi barber shop monopoli',
    'taglio capelli moderno',
    'modellatura barba professionale',
    'combo taglio barba',
    'servizi parrucchiere uomo monopoli'
  ],
});

export default function ServicesPage() {
  return <ServicesPageClient />;
}
