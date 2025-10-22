
import type { Metadata } from 'next';
import Script from 'next/script';
import GA from '@/components/analytics/ga';
import { Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppHeader from '@/components/layout/header';
import CookieProviderApp from '@/components/cookie/cookie-provider-app';
import ManageCookieLink from '@/components/cookie/manage-cookie-link';
import Link from 'next/link';
import { Facebook, Instagram } from 'lucide-react';
import { generateMetadata as generateSEOMetadata, businessStructuredData } from '@/lib/seo';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const playfairDisplay = PlayfairDisplay({
  variable: '--font-playfair-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  ...generateSEOMetadata(),
  icons: {
    icon: [
      { url: '/apptaglio16.png', sizes: '16x16', type: 'image/png' },
      { url: '/apptaglio16.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apptaglio16.png',
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className="scroll-smooth">
      <head>
        <Script
          id="business-structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(businessStructuredData),
          }}
        />
      </head>
      <body className={`${inter.variable} ${playfairDisplay.variable} antialiased font-sans bg-background text-foreground`}>
        <CookieProviderApp>
          <GA />
          <div className="flex flex-col min-h-screen">
            {/* <AppHeader /> */}
            <main className="flex-grow">
              {children}
            </main>
            <footer className="bg-muted/50 text-foreground/80 border-t border-border py-12">
            <div className="container mx-auto px-4">
              <div className="grid md:grid-cols-3 gap-8 mb-8">
                <div>
                  <h3 className="text-lg font-semibold font-title text-foreground mb-4">Informative</h3>
                  <ul className="space-y-2 text-sm">
                    <li><Link href="/cookie" className="hover:text-primary hover:underline">Cookie Policy</Link></li>
                    <li><Link href="/privacy" className="hover:text-primary hover:underline">Privacy Policy</Link></li>
                    <li><Link href="/terms" className="hover:text-primary hover:underline">Termini & Condizioni</Link></li>
                    <li><Link href="/faq" className="hover:text-primary hover:underline">FAQ</Link></li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg font-semibold font-title text-foreground mb-4">Contatti</h3>
                  <ul className="space-y-2 text-sm">
                    <li>Email: <a href="mailto:barbertagliocorto@gmail.com" className="hover:text-primary hover:underline">barbertagliocorto@gmail.com</a></li>
                    <li>PEC: <a href="mailto:tagliocortomonopoli@pec.it" className="hover:text-primary hover:underline">tagliocortomonopoli@pec.it</a></li>
                    <li>Tel: <a href="tel:+393280096350" className="hover:text-primary hover:underline">+39 328 009 6350</a></li>
                    <li>P.IVA: 06204740721</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg font-semibold font-title text-foreground mb-4">Seguici su</h3>
                  <div className="flex space-x-4">
                    <Link href="https://www.facebook.com/tagliocortoacconciature/?locale=it_IT" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-foreground/80 hover:text-primary">
                      <Facebook size={24} />
                    </Link>
                    <Link href="https://www.instagram.com/tagliocorto_/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-foreground/80 hover:text-primary">
                      <Instagram size={24} />
                    </Link>
                  </div>
                </div>
              </div>
              <div className="border-t border-border pt-8 text-center text-sm space-y-2">
                <p>&copy; {new Date().getFullYear()} FB Parrucchieri. Tutti i diritti riservati.</p>
                <p>
                  <ManageCookieLink />
                </p>
              </div>
            </div>
            </footer>
          </div>
        </CookieProviderApp>
        <Toaster />
      </body>
    </html>
  );
}
