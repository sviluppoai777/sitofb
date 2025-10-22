
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Accesso - Taglio Corto Barber Shop',
  description: 'Accedi o registrati al tuo account.',
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-background p-4">
      <main className="w-full max-w-md">
        {children}
      </main>
    </div>
  );
}
