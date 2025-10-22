"use client";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { useState, forwardRef } from 'react'; 
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/#home' },
  { name: 'Servizi', href: '/#services' },
  { name: 'Chi Siamo', href: '/#about' },
  { name: 'Team', href: '/#team' },
  { name: 'Recensioni', href: '/#reviews' },
  { name: 'Contatti', href: '/#contact' },
];

export default function AppHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-background/80 border-b border-border shadow-sm sticky top-0 z-50 backdrop-blur-md">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/#home" className="hover:opacity-90 transition-opacity">
          <div className="flex flex-col items-center group">
            <span className="text-3xl font-bold font-title text-[hsl(var(--brand-red))]">
              Taglio Corto
            </span>
          </div>
        </Link>
        
        <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
          {navItems.map((item) => (
            <Button key={item.name} variant="ghost" asChild className="text-xs lg:text-sm font-medium text-foreground hover:text-primary hover:bg-accent/50">
              <Link href={item.href}>{item.name}</Link>
            </Button>
          ))}
           <Button variant="default" asChild size="sm" className="ml-2 lg:ml-4 bg-primary hover:bg-primary/90 text-primary-foreground">
            <Link href="/book">Prenota Ora</Link>
          </Button>
        </nav>

        <div className="md:hidden flex items-center gap-2">
           <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label="Apri menu">
            <Menu className="h-6 w-6 text-foreground" />
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-border overflow-hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <nav className="flex flex-col px-4 py-2 space-y-1">
              {navItems.map((item) => (
                <Button key={item.name} variant="ghost" asChild className="w-full justify-start text-foreground hover:text-primary hover:bg-accent/50">
                  <Link href={item.href}>{item.name}</Link>
                </Button>
              ))}
              <Button variant="default" asChild className="w-full mt-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/book">Prenota Ora</Link>
              </Button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
