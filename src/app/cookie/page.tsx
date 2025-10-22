"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-10">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">🍪 COOKIE POLICY – FB PARRUCCHIERI</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm sm:prose lg:prose-lg dark:prose-invert">
          <h2>1. Cosa sono i cookie</h2>
          <p>
            I cookie sono piccoli file di testo che i siti visitati inviano al browser dell’utente,
            dove vengono memorizzati per essere poi ritrasmessi agli stessi siti alla visita successiva.
            I cookie consentono di raccogliere informazioni sulla navigazione per migliorare l’esperienza
            dell’utente e fornire funzionalità aggiuntive.
          </p>
          <p>I cookie possono essere:</p>
          <ul>
            <li><strong>Tecnici</strong>: necessari al funzionamento del sito.</li>
            <li><strong>Analitici</strong>: utilizzati per raccogliere dati statistici sull’uso del sito.</li>
            <li><strong>Di profilazione</strong>: utilizzati per tracciare la navigazione e proporre pubblicità personalizzate.</li>
          </ul>

          <h2>2. Tipologie di cookie utilizzati da questo sito</h2>
          <h3>Cookie tecnici (necessari)</h3>
          <ul>
            <li>Servono a garantire la normale navigazione e fruizione del sito.</li>
            <li>Non richiedono il consenso dell’utente.</li>
          </ul>

          <h3>Cookie analitici</h3>
          <ul>
            <li>Questo sito utilizza Google Analytics per analisi statistiche aggregate.</li>
            <li>
              Se anonimizzati (mascheramento IP + nessun incrocio con altri dati Google): equiparati ai
              cookie tecnici → non richiedono consenso.
            </li>
            <li>Se non anonimizzati: richiedono il consenso dell’utente tramite banner.</li>
          </ul>

          <h3>Cookie di profilazione/marketing</h3>
          <ul>
            <li>Utilizzati, previo consenso, per inviare messaggi pubblicitari personalizzati o comunicare i dati a partner commerciali.</li>
            <li>Attivati solo se l’utente presta esplicito consenso tramite banner.</li>
          </ul>

          <h2>3. Consenso all’uso dei cookie</h2>
          <p>
            Al primo accesso, compare un banner che consente di accettare tutti i cookie, rifiutarli o gestire le preferenze.
            L’utente può in ogni momento modificare le proprie scelte cliccando sul link
            <strong> “Gestisci cookie”</strong> presente nel footer del sito.
          </p>

          <h2>4. Gestione e disattivazione dei cookie</h2>
          <p>L’utente può gestire le proprie preferenze anche tramite il browser:</p>
          <ul>
            <li>
              Chrome: <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">istruzioni</a>
            </li>
            <li>
              Firefox: <a href="https://support.mozilla.org/it/kb/attivare-e-disattivare-i-cookie" target="_blank" rel="noopener noreferrer">istruzioni</a>
            </li>
            <li>
              Safari: <a href="https://support.apple.com/it-it/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer">istruzioni</a>
            </li>
            <li>
              Edge: <a href="https://support.microsoft.com/it-it/microsoft-edge/eliminare-i-cookie-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer">istruzioni</a>
            </li>
          </ul>

          <h2>5. Durata dei cookie</h2>
          <ul>
            <li><strong>Cookie di sessione</strong>: cancellati alla chiusura del browser.</li>
            <li><strong>Cookie persistenti</strong>: rimangono fino alla scadenza predefinita o finché l’utente non li elimina manualmente. I tempi di conservazione variano in base al tipo di cookie (vedi impostazioni del banner).</li>
          </ul>

          <h2>6. Trasferimento dati extra-UE</h2>
          <p>
            L’utilizzo di Google Analytics può comportare trasferimento di dati verso paesi extra-UE. In tal caso, il trattamento
            avviene secondo le garanzie previste dal GDPR (Clausole Contrattuali Standard).
          </p>

          <h2>7. Diritti dell’utente</h2>
          <p>
            L’utente può esercitare i diritti previsti dagli artt. 15-22 GDPR (accesso, rettifica, cancellazione, limitazione,
            opposizione, portabilità, revoca del consenso).
          </p>
          <p>
            Per esercitare i diritti:
             Titolare: FB Parrucchieri – [email/PEC]
            <br />Responsabile: Art Boundless S.r.l. – [email]
          </p>

          <hr />
          <h2>Banner Cookie</h2>
          <p>
            Questo sito utilizza cookie tecnici necessari al funzionamento e, previo consenso, cookie analitici e di profilazione per migliorare
            l’esperienza utente e inviare messaggi pubblicitari in linea con le preferenze.
          </p>
          <p>
            Cliccando su “Accetta tutti” acconsenti all’uso di tutti i cookie. Puoi gestire le preferenze o rifiutare i cookie non necessari
            cliccando su “Impostazioni cookie”. Per saperne di più consulta la presente Cookie Policy.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
