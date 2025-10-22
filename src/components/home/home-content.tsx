"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import Image from 'next/image'; // Import next/image
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Star, Loader2, Scissors as ScissorsIcon, MapPin, Phone, Mail, Award, Users, Heart, CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getBarbers, getServices } from "@/lib/firebaseService";
import type { Barber, Service } from "@/types";
import { sendContactMessage } from "@/app/contact/actions";
import { mockServices } from "@/data/mock-data";

const mockReviews = [
  {
    id: 1,
    name: "Roberta La Monaca",
    rating: 5,
    text:
      "Sono stata oggi per fare un taglio super corto e sono rimasta super soddisfatta. Gentilissimi e molto competenti. Finalmente una sfumatura come volevo!",
  },
  {
    id: 2,
    name: "Paolo",
    rating: 5,
    text:
      "Oggi ho fatto un salto dal parrucchiere e sono rimasto molto soddisfatto. Giuseppe ha dimostrato grande professionalità e simpatia. Il suo salone è accogliente, elegante e ricco di dettagli.",
  },
  {
    id: 3,
    name: "Antonio De Leo",
    rating: 5,
    text:
      "Mi sono sposato a Monopoli quest’estate venendo da Toronto e ho prenotato Taglio Corto per me e i miei testimoni. Hanno fatto un lavoro fantastico, siamo rimasti tutti molto soddisfatti del servizio. Li consiglio vivamente!",
  },
  {
    id: 4,
    name: "Gianfranco Mossa",
    rating: 5,
    text: "Ragazzi bravissimi 👏🏻",
  },
];

const contactFormSchema = z.object({
  name: z.string().min(2, { message: "Il nome è richiesto." }),
  email: z.string().email({ message: "Inserisci un'email valida." }),
  message: z.string().min(10, { message: "Il messaggio deve contenere almeno 10 caratteri." }),
});
type ContactFormValues = z.infer<typeof contactFormSchema>;

const sectionRevealVariant = {
  hidden: { opacity: 0, y: 50 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: "easeOut" }
  }
};

const serviceIconMap: { [key: string]: React.ElementType } = {
  'serv1': ScissorsIcon,
  'serv2': Award,
  'serv3': Users,
  'serv4': CalendarDays,
};

export default function HomeContent() {
  const pathname = usePathname();
  const { data: barbers = [], isLoading: isLoadingBarbers } = useQuery<Barber[]>({
    queryKey: ['barbers'],
    queryFn: getBarbers
  });
  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: getServices
  });
  // Ensure we always display the four canonical services. If Firestore has fewer,
  // backfill the missing ones from mockServices by ID.
  const requiredServiceIds = ['serv1', 'serv2', 'serv3', 'serv4'];
  const missingIds = requiredServiceIds.filter(id => !services.some(s => s.id === id));
  const backfill = mockServices.filter(s => missingIds.includes(s.id));
  const displayServices: Service[] = (services && services.length > 0)
    ? [...services, ...backfill]
    : mockServices;

  const heroVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.3, delayChildren: 0.2 }
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 100 }
    },
  };

  const buttonVariants = {
    hidden: { opacity: 0, scale: 0.5 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { type: "spring", stiffness: 200, damping: 10, delay: 0.8 }
    },
  };

  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const contactForm = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", message: "" },
  });

  const onContactSubmit = async (data: ContactFormValues) => {
    setIsSubmitting(true);
    
    try {
      const result = await sendContactMessage(data);

      if (result.success) {
        toast({
          title: "Messaggio Inviato!",
          description: "Grazie per averci contattato. Ti risponderemo al più presto.",
          variant: 'default',
          className: 'bg-success text-success-foreground'
        });
        contactForm.reset();
      } else {
        throw new Error(result.error || "Si è verificato un errore sconosciuto.");
      }
    } catch (error: any) {
       toast({
        title: "Errore Invio Messaggio",
        description: error.message || "Si è verificato un errore. Riprova più tardi.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const element = document.getElementById(hash.substring(1));
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, [pathname]);

  const teamMembers = isLoadingBarbers ? [] : barbers.map(barber => ({
    id: barber.id,
    name: barber.name,
    role: barber.id === 'op1' ? "Il Creativo" : barber.id === 'op2' ? "Il Classico" : "Il Tecnico",
    photoUrl: barber.imageUrl || "https://placehold.co/400x500.png",
    "data-ai-hint": barber['data-ai-hint'] || "barber portrait",
    quote: barber.id === 'op1' ? "Ogni taglio è un’opera d’arte, un’espressione unica di stile." : barber.id === 'op2' ? "La tradizione è la mia tela, la precisione il mio pennello." : "La perfezione non è un dettaglio, è il risultato di tecnica e passione."
  }));


  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <motion.section
        id="home"
        className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
        variants={heroVariants}
        initial="hidden"
        animate="visible"
      >
        <Image
          src="/herotaglio.png"
          alt="Barber shop hero background"
          fill
          quality={85}
          priority={true}
          sizes="100vw"
          className="z-0 object-cover brightness-75"
          data-ai-hint="barber shop atmosphere"
        />
        <div className="absolute inset-0 bg-black/40 z-10"></div> {/* Overlay */}

        <motion.div
          className="relative z-20 flex flex-col items-center justify-center text-center p-4"
        >
          <motion.h1
            className="font-title text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-white/90 drop-shadow-xl"
            variants={itemVariants}
          >
            Stile. Precisione. Identità.
          </motion.h1>
          <motion.p
            className="mt-4 md:mt-6 text-lg sm:text-xl md:text-2xl text-gray-200 max-w-2xl drop-shadow-lg"
            variants={itemVariants}
          >
            Riscopri il tuo stile con tagli sartoriali e un'esperienza unica. Taglio corto è più di un barber shop, è una dichiarazione di intenti.
          </motion.p>
          <motion.div
            variants={buttonVariants}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              asChild
              size="lg"
              className="mt-8 md:mt-10 px-8 py-6 md:px-10 md:py-7 text-lg md:text-xl bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-lg transition-transform duration-150 ease-in-out"
            >
              <Link href="/book">Prenota il Tuo Look</Link>
            </Button>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Services Section */}
      <section id="services" className="container mx-auto px-4 py-16 bg-muted/20">
        <h2 className="text-4xl font-bold font-title text-center mb-12">I Nostri Servizi</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {isLoadingServices ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="flex flex-col overflow-hidden h-full shadow-lg">
                <CardHeader className="bg-card p-6">
                  <div className="h-10 w-10 bg-gray-300 rounded animate-pulse mb-3"></div>
                  <div className="h-8 bg-gray-300 rounded animate-pulse w-3/4"></div>
                </CardHeader>
                <CardContent className="p-6 flex flex-col flex-grow">
                  <div className="h-6 bg-gray-300 rounded animate-pulse w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded animate-pulse mb-1"></div>
                  <div className="h-4 bg-gray-300 rounded animate-pulse mb-6 w-5/6"></div>
                  <div className="h-10 bg-gray-400 rounded animate-pulse mt-auto w-full"></div>
                </CardContent>
              </Card>
            ))
          ) : (
            displayServices.map((service, index) => {
              const Icon = serviceIconMap[service.id] || ScissorsIcon;
              return (
                <motion.div
                  key={service.id}
                  custom={index}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.3 }}
                  variants={sectionRevealVariant}
                  whileHover={{ scale: 1.03, y: -5, boxShadow: "0px 10px 20px rgba(0,0,0,0.1)" }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Card className="flex flex-col overflow-hidden h-full shadow-lg">
                    <CardHeader className="bg-card p-6">
                      <Icon className="h-10 w-10 text-primary mb-3" />
                      <CardTitle className="text-2xl font-title">{service.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 flex flex-col flex-grow">
                      
                      <p className="text-sm text-foreground/80 mb-6 flex-grow">
                        {service.description || "Descrizione del servizio non disponibile."}
                      </p>
                      <Button asChild className="mt-auto w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                        <Link href={`/book?serviceId=${service.id}`}>Prenota Ora</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="container mx-auto px-4 py-16">
        <h2 className="text-4xl font-bold font-title text-center mb-12">Chi Siamo</h2>
        <div className="max-w-3xl mx-auto text-lg text-foreground/80 space-y-6">
          <p>
            Taglio Corto nasce dalla determinazione di reinventarsi, sfidare il presente e costruire un futuro attraverso l'innovazione. I fondatori, già affermati nel settore dell'hairstyle, portano una nuova prospettiva aprendo le porte del salone a un pubblico maschile, creando un ambiente coinvolgente e all’avanguardia.
          </p>
          <p>
            Manteniamo vivi, come dal primo giorno, i valori di professionalità, cura e passione, guidati sempre dalla voglia di innovare e crescere insieme ai nostri clienti.
          </p>
          <p className="font-semibold text-primary text-xl text-center mt-8">
            Passione, Innovazione, Creatività
          </p>
        </div>
      </section>

      {/* Team Section */}
      <section id="team" className="bg-background text-foreground py-16">
        <h2 className="text-4xl font-bold font-title text-center mb-12">Il Nostro Team</h2>
        <div className="container mx-auto px-4 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoadingBarbers ? (
                Array.from({ length: 3 }).map((_, index) => (
                    <Card key={index} className="flex flex-col overflow-hidden h-full shadow-lg text-center bg-card">
                         <div className="relative w-full aspect-square md:aspect-[4/5] bg-gray-300 rounded animate-pulse"></div>
                         <CardHeader>
                            <div className="h-8 bg-gray-300 rounded animate-pulse w-3/4 mx-auto"></div>
                            <div className="h-6 bg-gray-300 rounded animate-pulse w-1/2 mx-auto mt-2"></div>
                         </CardHeader>
                         <CardContent className="p-6 pt-0 flex flex-col flex-grow">
                            <div className="h-4 bg-gray-300 rounded animate-pulse mb-1"></div>
                            <div className="h-4 bg-gray-300 rounded animate-pulse mb-6 w-5/6 mx-auto"></div>
                            <div className="h-10 bg-gray-400 rounded animate-pulse mt-auto w-full"></div>
                         </CardContent>
                    </Card>
                ))
            ) : (
                teamMembers.map((member, index) => (
                    <motion.div
                    key={member.id}
                    custom={index}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={sectionRevealVariant}
                    whileHover={{ scale: 1.03, y: -5, boxShadow: "0px 10px 20px rgba(0,0,0,0.1)" }}
                    transition={{ type: "spring", stiffness: 300 }}
                >
                    <Card className="flex flex-col overflow-hidden h-full shadow-lg text-center bg-card">
                        <div className="relative w-full aspect-square md:aspect-[4/5] bg-muted/30">
                            <Image
                                src={member.photoUrl}
                                alt={`Foto di ${member.name}`}
                                fill
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                className="object-cover object-top"
                                data-ai-hint={member['data-ai-hint']}
                            />
                        </div>
                        <CardHeader>
                            <CardTitle className="text-3xl font-title">{member.name}</CardTitle>
                            <CardDescription className="text-primary font-semibold text-lg">{member.role}</CardDescription>
                        </CardHeader>
                        <CardContent className="p-6 pt-0 flex flex-col flex-grow">
                            <p className="italic text-foreground/80 mb-6 flex-grow">
                            "{member.quote}"
                            </p>
                            <Button asChild className="mt-auto w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                                <Link href={`/book?barberId=${member.id}`}>{`Prenota con ${member.name}`}</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </motion.div>
                ))
            )}
        </div>
      </section>

      {/* Reviews Section */}
      <section id="reviews" className="container mx-auto px-4 py-16">
        <h2 className="text-4xl font-bold font-title text-center mb-12">Dicono di Noi</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {mockReviews.map(review => (
            <motion.div
              key={review.id}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={sectionRevealVariant}
              whileHover={{ scale: 1.02, y: -3, boxShadow: "0px 8px 15px rgba(0,0,0,0.1)" }}
              transition={{ type: "spring", stiffness: 400 }}
            >
              <Card className="shadow-lg h-full bg-card">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-xl font-title">{review.name}</CardTitle>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-5 w-5 ${i < review.rating ? 'text-accent fill-accent' : 'text-muted-foreground'}`} />
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/80 italic">"{review.text}"</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
        
        {/* Call to Action per lasciare recensioni Google */}
        <motion.div 
          id="reviuw"
          className="mt-12 text-center scroll-mt-24 sm:scroll-mt-28"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={sectionRevealVariant}
        >
          <div className="bg-card/50 rounded-lg p-8 border shadow-lg">
            <h3 className="text-2xl font-bold font-title mb-4">Hai visitato il nostro barber shop?</h3>
            <p className="text-foreground/80 mb-6">
              La tua opinione è importante per noi! Condividi la tua esperienza e aiuta altri clienti a scoprire i nostri servizi.
            </p>
            <Button 
              asChild 
              size="lg" 
              className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto px-4 py-3 text-base sm:px-8 sm:py-6 sm:text-lg"
            >
              <a 
                href="https://g.page/r/CRU0vsDA2FwpEBM/review"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 text-center whitespace-normal break-words leading-snug"
              >
                <Star className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="mx-1">Lascia una Recensione su Google</span>
                <Star className="h-4 w-4 sm:h-5 sm:w-5" />
              </a>
            </Button>
          </div>
        </motion.div>
      </section>

       {/* Wedding Section */}
      <section id="sposo" className="bg-muted/20 py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={sectionRevealVariant}
            className="grid md:grid-cols-2 gap-8 md:gap-12 items-center bg-card p-8 md:p-12 rounded-lg shadow-xl"
          >
            <div className="order-2 md:order-1">
              <div className="flex items-center gap-2 text-primary mb-2">
                <ScissorsIcon className="h-5 w-5"/>
                <span className="font-semibold tracking-widest uppercase text-sm">Wedding Barber</span>
              </div>
              <h2 className="text-4xl font-bold font-title mb-4">Barber per il tuo Matrimonio</h2>
              <p className="text-foreground/80 text-lg mb-6">
                Francesco – il tuo Barber di fiducia. Nel giorno più importante, ogni dettaglio conta: taglio e rifinitura direttamente in location per uno stile elegante e impeccabile. Su richiesta, il servizio è disponibile anche per amici e familiari.
              </p>
              <blockquote className="border-l-4 border-primary pl-4 italic text-foreground/70 my-6">
                "Grazie a Francesco mi sono sentito impeccabile nel mio giorno speciale."
                 <cite className="block not-italic mt-2 font-semibold text-foreground/90">— Marco</cite>
              </blockquote>
              <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <a href="tel:+393496280100">Pianifica il tuo Servizio Barber</a>
              </Button>
            </div>
            <div className="order-1 md:order-2">
              <div className="relative aspect-video rounded-lg overflow-hidden shadow-lg">
                <Image
                  src="/matrimonio.png"
                  alt="Tavola elegantemente apparecchiata per un matrimonio"
                  fill
                  className="object-cover"
                  data-ai-hint="wedding reception details"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="container mx-auto px-4 py-16">
        <h2 className="text-4xl font-bold font-title text-center mb-12">Contattaci</h2>
        <div className="grid md:grid-cols-2 gap-12 items-start">
          <div>
            <h3 className="text-2xl font-title font-semibold mb-4">Vieni a Trovarci</h3>
            <p className="text-foreground/80 mb-2 flex items-center"><MapPin className="mr-2 h-5 w-5 text-primary/80" />Via U. Rattazzi, 105, 70043 Monopoli BA</p>
            <p className="text-foreground/80 mb-2 flex items-center"><Phone className="mr-2 h-5 w-5 text-primary/80" /><a href="tel:+393496280100" className="text-primary hover:underline">328 009 6350</a></p>
            <p className="text-foreground/80 mb-6 flex items-center"><Mail className="mr-2 h-5 w-5 text-primary/80" /><a href="mailto:barbertagliocorto@gmail.com" className="text-primary hover:underline">barbertagliocorto@gmail.com</a></p>

            <div className="aspect-video w-full rounded-md overflow-hidden shadow-lg">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3034.349149363065!2d17.29452397661617!3d40.95252892074363!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1346452e81146a29%3A0x8bd506385618820c!2sVia%20U.%20Rattazzi%2C%20105%2C%2070043%20Monopoli%20BA!5e0!3m2!1sit!2sit!4v1721998495138!5m2!1sit!2sit"
                width="100%"
                height="100%"
                style={{ border:0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Mappa Barber Shop"
                data-ai-hint="map barber shop location"
              ></iframe>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-title font-semibold mb-4">Scrivici un Messaggio</h3>
            <form onSubmit={contactForm.handleSubmit(onContactSubmit)} className="space-y-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">Nome</label>
                <Input id="name" {...contactForm.register("name")} placeholder="Il tuo nome" />
                {contactForm.formState.errors.name && <p className="text-sm text-destructive mt-1">{contactForm.formState.errors.name.message}</p>}
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1">Email</label>
                <Input id="email" type="email" {...contactForm.register("email")} placeholder="latua@email.com" />
                {contactForm.formState.errors.email && <p className="text-sm text-destructive mt-1">{contactForm.formState.errors.email.message}</p>}
              </div>
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-foreground mb-1">Messaggio</label>
                <Textarea id="message" {...contactForm.register("message")} placeholder="Scrivi qui il tuo messaggio..." rows={5} />
                {contactForm.formState.errors.message && <p className="text-sm text-destructive mt-1">{contactForm.formState.errors.message.message}</p>}
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Invia Messaggio"}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
