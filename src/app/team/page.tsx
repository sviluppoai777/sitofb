
import type { Metadata } from 'next';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo';
import TeamPageClient from './team-client';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Il Nostro Team - Barbieri Professionisti | Taglio Corto Monopoli',
  description: 'Conosci Francesco, Giuseppe e Walter: i nostri barbieri esperti specializzati in tagli moderni e tradizionali. Prenota con il tuo barbiere preferito.',
  keywords: [
    'barbieri monopoli',
    'francesco barbiere',
    'giuseppe barbiere', 
    'walter barbiere',
    'team taglio corto',
    'barbieri professionisti monopoli'
  ],
  canonical: '/team'
});

export default function TeamPage() {
  return <TeamPageClient />;
}
