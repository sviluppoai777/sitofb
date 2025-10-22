

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <Card className="max-w-4xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="text-4xl font-bold font-title text-center">Termini e Condizioni</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8 text-foreground/80 leading-relaxed">
          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">1. Oggetto del Servizio</h2>
            <p>
              FB Parrucchieri fornisce un servizio di prenotazione online per trattamenti di parrucchiere e acconciatura. I presenti Termini e Condizioni regolano l'accesso e l'utilizzo della piattaforma di prenotazione da parte degli utenti. L'utilizzo del servizio implica la piena accettazione dei presenti termini.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">2. Prenotazione degli Appuntamenti</h2>
            <p>
              Per prenotare un appuntamento, l'utente è tenuto a fornire informazioni veritiere e corrette, tra cui nome, cognome, numero di telefono e indirizzo email.
              La prenotazione è da considerarsi confermata solo al ricevimento di una comunicazione di conferma da parte di FB Parrucchieri (solitamente via email o notifica sulla piattaforma).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">3. Cancellazione e Modifica degli Appuntamenti</h2>
            <p>
              L'utente può cancellare o modificare il proprio appuntamento senza penalità fino a 24 ore prima dell'orario fissato, tramite la propria area personale o contattando direttamente il salone.
              Per cancellazioni effettuate con meno di 24 ore di preavviso o in caso di mancata presentazione ("no-show"), FB Parrucchieri si riserva il diritto di addebitare una penale o di limitare future prenotazioni da parte dell'utente.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">4. Obblighi dell'Utente</h2>
            <p>
              L'utente si impegna a utilizzare il servizio in modo lecito e corretto. È responsabilità dell'utente presentarsi puntuale all'appuntamento. In caso di ritardo, il salone potrebbe non essere in grado di garantire l'esecuzione completa del servizio prenotato.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">5. Limitazione di Responsabilità</h2>
            <p>
              FB Parrucchieri non sarà responsabile per eventuali disservizi imputabili a cause di forza maggiore, problemi tecnici della piattaforma non dipendenti dalla propria volontà, o per eventuali danni diretti o indiretti subiti dall'utente a causa dell'utilizzo del servizio.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">6. Legge Applicabile</h2>
            <p>
              I presenti Termini e Condizioni sono regolati dalla legge italiana. Per qualsiasi controversia che dovesse sorgere in relazione all'interpretazione, esecuzione o validità dei presenti termini, sarà competente in via esclusiva il Foro della città in cui ha sede FB Parrucchieri.
            </p>
          </section>
          
           <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">7. Modifiche ai Termini</h2>
            <p>
              FB Parrucchieri si riserva il diritto di modificare i presenti Termini e Condizioni in qualsiasi momento. Le modifiche saranno efficaci dal momento della loro pubblicazione sul sito.
            </p>
          </section>
          
          <p className="text-sm text-muted-foreground pt-4 border-t border-border">Ultimo aggiornamento: 4 Luglio 2024</p>
        </CardContent>
      </Card>
    </div>
  );
}

