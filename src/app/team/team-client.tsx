"use client";

import Image from 'next/image';
import { useQuery, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Barber } from '@/types';
import { getBarbers } from '@/lib/firebaseService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const queryClient = new QueryClient();

const TeamMemberSkeleton = () => (
  <Card className="overflow-hidden">
    <div className="relative aspect-[4/5]">
      <Skeleton className="w-full h-full" />
    </div>
    <CardHeader>
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-4 w-full mb-2" />
      <Skeleton className="h-4 w-2/3 mb-4" />
      <Skeleton className="h-10 w-full" />
    </CardContent>
  </Card>
);

function TeamContent() {
  const { data: barbers = [], isLoading, error } = useQuery<Barber[]>({
    queryKey: ['barbers'],
    queryFn: getBarbers,
  });

  if (error) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-4xl font-bold font-title mb-4">Errore nel caricamento</h1>
        <p className="text-muted-foreground">Si è verificato un errore nel caricamento del team. Riprova più tardi.</p>
      </div>
    );
  }

  const teamMembers = barbers.map(barber => ({
    id: barber.id,
    name: barber.name,
    role: barber.id === 'op1' ? "Il Creativo" : barber.id === 'op2' ? "Il Classico" : "Il Tecnico",
    photoUrl: barber.imageUrl || "https://placehold.co/400x500.png",
    quote: barber.id === 'op1' ? "Ogni taglio è un'opera d'arte, un'espressione unica di stile." : barber.id === 'op2' ? "La tradizione è la mia tela, la precisione il mio pennello." : "La perfezione non è un dettaglio, è il risultato di tecnica e passione.",
    services: barber.services || []
  }));

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold font-title mb-4">Il Nostro Team</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Incontra i nostri professionisti esperti, ognuno con il proprio stile unico e la passione per l'eccellenza
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              <TeamMemberSkeleton key={index} />
            ))
          : teamMembers.map((member) => (
              <Card key={member.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative aspect-[4/5] bg-muted/30">
                  <Image
                    src={member.photoUrl}
                    alt={`Foto di ${member.name} - ${member.role} da Taglio Corto`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover object-top"
                  />
                </div>
                <CardHeader>
                  <CardTitle className="text-2xl font-title">{member.name}</CardTitle>
                  <CardDescription className="text-primary font-semibold">
                    {member.role}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <blockquote className="italic text-muted-foreground mb-6">
                    "{member.quote}"
                  </blockquote>
                  <Button asChild className="w-full">
                    <Link href={`/book?barberId=${member.id}`}>
                      Prenota con {member.name}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
      </div>

      <div className="text-center mt-12">
        <p className="text-muted-foreground mb-4">
          Ogni membro del nostro team porta anni di esperienza e una passione autentica per l'arte del barbiere.
        </p>
        <Button asChild variant="outline">
          <Link href="/book">Prenota il Tuo Appuntamento</Link>
        </Button>
      </div>
    </div>
  );
}

export default function TeamPageClient() {
  return (
    <QueryClientProvider client={queryClient}>
      <TeamContent />
    </QueryClientProvider>
  );
}
