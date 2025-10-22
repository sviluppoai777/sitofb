
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import Link from "next/link";

const faqs = [
    {
        question: "Come posso prenotare un appuntamento?",
        answer: "Puoi prenotare facilmente attraverso il nostro sito! Clicca su 'Prenota Ora', scegli il barbiere, il servizio che desideri, la data e l'orario che preferisci. Compila i tuoi dati e conferma la prenotazione. Riceverai una conferma via email."
    },
    
    {
        question: "Posso scegliere un barbiere specifico?",
        answer: "Assolutamente sì! Durante il processo di prenotazione, puoi selezionare il tuo barbiere preferito dal menu a tendina. Se non hai preferenze, puoi lasciare l'opzione predefinita."
    },
    {
        question: "Cosa succede se arrivo in ritardo?",
        answer: "Ti chiediamo gentilmente di arrivare puntuale. Un piccolo ritardo (massimo 5-10 minuti) potrebbe essere gestibile, ma per ritardi maggiori potremmo essere costretti a ridurre la durata del servizio o a riprogrammare l'appuntamento per non penalizzare i clienti successivi."
    },
    {
        question: "Come posso cancellare o modificare la mia prenotazione?",
        answer: "Puoi cancellare o modificare il tuo appuntamento fino a 24 ore prima accedendo alla tua area personale sulla applicazione. Per modifiche o cancellazioni urgenti, ti preghiamo di contattarci telefonicamente."
    },
    {
        question: "Quali metodi di pagamento accettate?",
        answer: "Accettiamo pagamenti in contanti, con carte di debito e con le principali carte di credito (Visa, MasterCard, American Express)."
    },
    
]

export default function FAQPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold font-title text-center mb-12">Domande Frequenti (FAQ)</h1>
        <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
                 <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-lg text-left font-semibold hover:no-underline">
                        {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-base text-muted-foreground leading-relaxed">
                      <div dangerouslySetInnerHTML={{ __html: faq.answer }} />
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
         <p className="text-center mt-12 text-muted-foreground">
            Non hai trovato la risposta? <Link href="/#contact" className="text-primary hover:underline">Contattaci direttamente</Link>.
        </p>
      </div>
    </div>
  );
}
