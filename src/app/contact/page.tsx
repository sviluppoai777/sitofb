
"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { sendContactMessage } from "./actions";

const contactFormSchema = z.object({
  name: z.string().min(2, { message: "Il nome è richiesto." }),
  email: z.string().email({ message: "Inserisci un'email valida." }),
  message: z.string().min(10, { message: "Il messaggio deve contenere almeno 10 caratteri." }),
});
export type ContactFormValues = z.infer<typeof contactFormSchema>;

export default function ContactPage() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", message: "" },
  });

  const onSubmit = async (data: ContactFormValues) => {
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
        form.reset();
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

  return (
    <div className="container mx-auto px-4 py-16">
      <h1 className="text-4xl font-bold font-title text-center mb-12">Contattaci</h1>
      <div className="grid md:grid-cols-2 gap-12 items-start">
        <div>
          <h2 className="text-2xl font-title font-semibold mb-4">Vieni a Trovarci</h2>
          <p className="text-foreground/80 mb-2">Via U. Rattazzi, 105, 70043 Monopoli BA</p>
          <p className="text-foreground/80 mb-2">Telefono: <a href="tel:+393280096350" className="text-primary hover:underline">+39 328 009 6350</a></p>
          <p className="text-foreground/80 mb-6">Email: <a href="mailto:barbertagliocorto@gmail.com" className="text-primary hover:underline">barbertagliocorto@gmail.com</a></p>
          
          <div className="aspect-video w-full rounded-md overflow-hidden shadow-lg">
            {/* Replace with Google Maps Embed */}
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
          <h2 className="text-2xl font-title font-semibold mb-4">Scrivici un Messaggio</h2>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">Nome</label>
              <Input id="name" {...form.register("name")} placeholder="Il tuo nome" />
              {form.formState.errors.name && <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1">Email</label>
              <Input id="email" type="email" {...form.register("email")} placeholder="latua@email.com" />
              {form.formState.errors.email && <p className="text-sm text-destructive mt-1">{form.formState.errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-foreground mb-1">Messaggio</label>
              <Textarea id="message" {...form.register("message")} placeholder="Scrivi qui il tuo messaggio..." rows={5} />
              {form.formState.errors.message && <p className="text-sm text-destructive mt-1">{form.formState.errors.message.message}</p>}
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Invia Messaggio"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
