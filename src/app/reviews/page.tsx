
// Placeholder for Reviews Page
// Will implement carousel and animations in a future step.
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, ExternalLink } from "lucide-react";

const mockReviews = [
  { id: 1, name: "Marco L.", rating: 5, text: "Servizio impeccabile e atmosfera fantastica. Bruno è un maestro!" },
  { id: 2, name: "Giulia S.", rating: 5, text: "Leo ha capito subito cosa volevo, taglio super creativo. Consigliatissimo!" },
  { id: 3, name: "Luca M.", rating: 4, text: "Adriano è molto tecnico e preciso. Ottimo rapporto qualità/prezzo." },
  { id: 4, name: "Sofia P.", rating: 5, text: "Il miglior barber shop della città. Professionali e gentili." },
];

export default function ReviewsPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <h1 className="text-4xl font-bold font-title text-center mb-12">Dicono di Noi</h1>
      <div className="grid md:grid-cols-2 gap-8">
        {mockReviews.map(review => (
          <Card key={review.id} className="shadow-lg">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-xl font-title">{review.name}</CardTitle>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`h-5 w-5 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-foreground/80 italic">"{review.text}"</p>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Call to Action per lasciare recensioni */}
      <div className="mt-12 text-center">
        <div className="bg-card/50 rounded-lg p-8 border">
          <h2 className="text-2xl font-bold font-title mb-4">Hai visitato il nostro barber shop?</h2>
          <p className="text-foreground/80 mb-6">
            La tua opinione è importante per noi! Condividi la tua esperienza e aiuta altri clienti a scoprire i nostri servizi.
          </p>
          <Button 
            asChild 
            size="lg" 
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <a 
              href="https://g.page/r/CRU0vsDA2FwpEBM/review"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
            >
              <Star className="h-5 w-5" />
              Lascia una Recensione su Google
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </div>
      
      {/* Placeholder for carousel controls */}
    </div>
  );
}
