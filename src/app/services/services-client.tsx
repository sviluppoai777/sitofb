"use client";

import { useQuery, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Service } from "@/types";
import { getServices } from "@/lib/firebaseService";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Award, Scissors, Users } from "lucide-react";

const queryClient = new QueryClient();

// This maps service IDs to icons, as we don't store components in Firestore
const serviceIconMap: { [key: string]: React.ElementType } = {
  'serv1': Scissors,
  'serv2': Award,
  'serv3': Users,
};

function ServicesContent() {
  const { data: services = [], isLoading, error } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: getServices,
  });

  if (error) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-4xl font-bold font-title mb-4">Errore nel caricamento</h1>
        <p className="text-muted-foreground">Si è verificato un errore nel caricamento dei servizi. Riprova più tardi.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold font-title mb-4">I Nostri Servizi</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Scopri la gamma completa dei nostri servizi professionali per la cura dei capelli e della barba
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="overflow-hidden">
                <CardHeader>
                  <Skeleton className="h-8 w-8 rounded mb-2" />
                  <Skeleton className="h-6 w-3/4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3 mb-4" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))
          : services.map((service: Service) => {
              const Icon = serviceIconMap[service.id] || Scissors;
              return (
                <Card key={service.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <Icon className="h-8 w-8 text-primary mb-2" />
                    <CardTitle className="text-2xl font-title">{service.name}</CardTitle>
                    <CardDescription className="text-sm text-muted-foreground">
                      Durata: {service.duration} minuti
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-6">{service.description}</p>
                    <Button asChild className="w-full">
                      <Link href={`/book?serviceId=${service.id}`}>
                        Prenota Ora
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      <div className="text-center mt-12">
        <p className="text-muted-foreground mb-4">
          Non trovi il servizio che cerchi? Contattaci per una consulenza personalizzata.
        </p>
        <Button asChild variant="outline">
          <Link href="/contact">Contattaci</Link>
        </Button>
      </div>
    </div>
  );
}

export default function ServicesPageClient() {
  return (
    <QueryClientProvider client={queryClient}>
      <ServicesContent />
    </QueryClientProvider>
  );
}
