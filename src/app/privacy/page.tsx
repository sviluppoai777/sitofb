
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <Card className="max-w-4xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="text-4xl font-bold font-title text-center">PRIVACY POLICY – FB PARRUCCHIERI</CardTitle>
          <p className="text-sm text-muted-foreground text-center mt-2">Ultimo aggiornamento: 19 ottobre 2025</p>
        </CardHeader>
        <CardContent className="space-y-8 text-foreground/80 leading-relaxed">
          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">1. Titolare del trattamento</h2>
            <p>Il Titolare del trattamento dei dati personali è:</p>
            <div className="mt-2 pl-4">
              <p><strong>FB Parrucchieri</strong></p>
              <p>Via Urbano Rattazzi 105</p>
              <p>70043 Monopoli (BA)</p>
              <p>P.IVA: 06204740721</p>
              <p>Codice Fiscale: LCNGPP84T03F376Y</p>
              <p>Email: <a href="mailto:barbertagliocorto@gmail.com" className="text-primary hover:underline">barbertagliocorto@gmail.com</a></p>
              <p>PEC:  tagliocortomonopoli@pec.it</p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">2. Dati personali trattati</h2>
            <p>I dati raccolti tramite il sito e i servizi di prenotazione includono:</p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li><strong>Dati identificativi:</strong> nome e cognome</li>
              <li><strong>Dati di contatto:</strong> indirizzo email, numero di telefono</li>
              <li><strong>Dati relativi alle prenotazioni:</strong> data, ora, servizi richiesti, note e preferenze del cliente</li>
              <li><strong>Cronologia delle prenotazioni:</strong> storico dei servizi fruiti</li>
              <li><strong>Dati di navigazione e cookie:</strong> indirizzo IP, browser utilizzato, pagine visitate, dati di sessione (per dettagli vedere Cookie Policy)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">3. Finalità del trattamento e basi giuridiche</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-foreground">3.1 Gestione prenotazioni e servizi richiesti</h3>
                <p><strong>Base giuridica:</strong> esecuzione di un contratto (art. 6.1.b GDPR)</p>
                <p>I dati sono necessari per confermare, modificare o cancellare prenotazioni e per erogare i servizi richiesti.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">3.2 Comunicazioni relative alle prenotazioni</h3>
                <p><strong>Base giuridica:</strong> esecuzione di un contratto (art. 6.1.b GDPR)</p>
                <p>Invio di conferme, promemoria, modifiche o cancellazioni relative alle prenotazioni effettuate.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">3.3 Invio di comunicazioni promozionali e newsletter</h3>
                <p><strong>Base giuridica:</strong> consenso espresso (art. 6.1.a GDPR)</p>
                <p>Invio di offerte, promozioni e newsletter del Titolare. Il consenso può essere revocato in qualsiasi momento.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">3.4 Comunicazione dei dati a partner commerciali terzi</h3>
                <p><strong>Base giuridica:</strong> consenso espresso e separato (art. 6.1.a GDPR)</p>
                <p>Comunicazione dei dati a partner commerciali per finalità di marketing. Questo consenso è facoltativo e separato da quello per le comunicazioni del Titolare.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">3.5 Analisi statistiche e miglioramento del sito</h3>
                <p><strong>Base giuridica:</strong> consenso espresso (art. 6.1.a GDPR)</p>
                <p>Utilizzo di Google Analytics per analizzare il traffico e migliorare l'esperienza utente.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">3.6 Adempimento di obblighi legali e fiscali</h3>
                <p><strong>Base giuridica:</strong> obbligo legale (art. 6.1.c GDPR)</p>
                <p>Conservazione dei dati necessari per adempimenti fiscali, contabili e di legge.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">4. Modalità del trattamento</h2>
            <p>
              I dati personali vengono trattati con strumenti elettronici e, quando necessario, cartacei, nel rispetto dei principi di liceità, correttezza, trasparenza e minimizzazione previsti dal GDPR.
            </p>
            <p className="mt-3"><strong>Misure di sicurezza adottate:</strong></p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li>Cifratura delle comunicazioni tramite protocollo SSL/TLS</li>
              <li>Accesso ai dati limitato mediante credenziali personali</li>
              <li>Backup regolari dei dati</li>
              <li>Sistemi di protezione da accessi non autorizzati</li>
              <li>Formazione del personale autorizzato al trattamento</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">5. Conservazione dei dati</h2>
            <p>I dati personali vengono conservati per il tempo strettamente necessario alle finalità per cui sono stati raccolti:</p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li><strong>Prenotazioni e servizi:</strong> 24 mesi dalla conclusione del servizio</li>
              <li><strong>Dati per finalità di marketing:</strong> fino a revoca del consenso o richiesta di cancellazione</li>
              <li><strong>Cookie e dati di navigazione:</strong> secondo la durata indicata nella Cookie Policy</li>
              <li><strong>Dati dopo revoca del consenso:</strong> cancellati entro 30 giorni dalla richiesta, salvo obblighi di legge</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">6. Destinatari dei dati</h2>
            <p>I dati personali potranno essere comunicati a:</p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li><strong>Personale interno</strong> autorizzato dal Titolare</li>
              <li><strong>Fornitori di servizi tecnici:</strong> hosting, servizi email, CRM, piattaforme di prenotazione online</li>
              <li><strong>Partner commerciali:</strong> solo previo consenso espresso e separato dell'utente</li>
              <li><strong>Autorità competenti:</strong> su richiesta, in adempimento di obblighi di legge</li>
            </ul>
            <p className="mt-3">Tutti i soggetti terzi che trattano dati per conto del Titolare sono vincolati contrattualmente al rispetto del GDPR.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">7. Trasferimento dati extra-UE</h2>
            <p>
              L'utilizzo di alcuni servizi (es. Google Analytics, servizi cloud) può comportare il trasferimento di dati personali al di fuori dello Spazio Economico Europeo.
            </p>
            <p className="mt-3">Il Titolare garantisce che ogni trasferimento avviene in conformità al Capo V del GDPR, mediante:</p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li>Decisioni di adeguatezza della Commissione Europea</li>
              <li>Clausole Contrattuali Standard (SCC) approvate dalla Commissione Europea</li>
              <li>Altre garanzie adeguate previste dalla normativa</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">8. Diritti dell'interessato</h2>
            <p>Gli utenti possono esercitare in qualsiasi momento i diritti previsti dagli articoli 15-22 del GDPR:</p>
            <div className="space-y-3 mt-3">
              <div>
                <h3 className="font-semibold text-foreground">8.1 Diritto di accesso (art. 15 GDPR)</h3>
                <p>Ottenere conferma che sia in corso un trattamento dei propri dati e riceverne copia.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.2 Diritto di rettifica (art. 16 GDPR)</h3>
                <p>Ottenere la correzione di dati personali inesatti o incompleti.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.3 Diritto di cancellazione (art. 17 GDPR)</h3>
                <p>Ottenere la cancellazione dei dati personali ("diritto all'oblio"), salvo obblighi di legge.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.4 Diritto di limitazione (art. 18 GDPR)</h3>
                <p>Ottenere la limitazione del trattamento in specifiche circostanze.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.5 Diritto di opposizione (art. 21 GDPR)</h3>
                <p>Opporsi al trattamento dei propri dati per motivi legittimi.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.6 Diritto alla portabilità (art. 20 GDPR)</h3>
                <p>Ricevere i dati in formato strutturato e leggibile e trasmetterli ad altro titolare.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.7 Diritto di revoca del consenso</h3>
                <p>Revocare il consenso in qualsiasi momento, senza pregiudicare la liceità del trattamento effettuato prima della revoca.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">8.8 Diritto di reclamo</h3>
                <p>Proporre reclamo all'Autorità Garante per la Protezione dei Dati Personali.</p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-muted/50 rounded-lg">
              <p className="font-semibold text-foreground mb-2">Come esercitare i diritti:</p>
              <p>Le richieste vanno inviate a:</p>
              <ul className="mt-2 space-y-1">
                <li>Email: <a href="mailto:barbertagliocorto@gmail.com" className="text-primary hover:underline">barbertagliocorto@gmail.com</a></li>
                <li>PEC:  tagliocortomonopoli@pec.it</li>
                <li>Posta ordinaria: Via Urbano Rattazzi 105, 70043 Monopoli (BA)</li>
              </ul>
              <p className="mt-2 text-sm">Il Titolare risponderà entro 30 giorni dalla ricezione della richiesta.</p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">9. Cookie e strumenti di tracciamento</h2>
            <p>Il sito utilizza diverse tipologie di cookie:</p>
            <div className="space-y-3 mt-3">
              <div>
                <h3 className="font-semibold text-foreground">9.1 Cookie tecnici</h3>
                <p><strong>Non richiedono consenso</strong> - Necessari al funzionamento del sito (es. sessione, autenticazione, preferenze).</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">9.2 Cookie analitici</h3>
                <p><strong>Richiedono consenso</strong> - Utilizzati per analisi statistiche tramite Google Analytics.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">9.3 Cookie di profilazione/marketing</h3>
                <p><strong>Richiedono consenso</strong> - Attivati solo previo consenso esplicito dell'utente per finalità promozionali.</p>
              </div>
            </div>
            <p className="mt-3">Le modalità di utilizzo dei cookie, la loro durata e le opzioni di gestione sono descritte in dettaglio nella Cookie Policy disponibile sul sito.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">10. Minori</h2>
            <p>
              I servizi di FB Parrucchieri non sono destinati a minori di 16 anni. Non raccogliamo consapevolmente dati personali di minori senza il consenso esplicito dei genitori o tutori legali.
            </p>
            <p className="mt-2">
              Se il Titolare viene a conoscenza di aver raccolto dati di minori senza il consenso richiesto, provvederà alla loro immediata cancellazione.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">11. Modifiche alla Privacy Policy</h2>
            <p>
              Il Titolare si riserva il diritto di modificare o aggiornare la presente Privacy Policy in qualsiasi momento.
            </p>
            <p className="mt-3">Le modifiche sostanziali saranno comunicate agli utenti registrati tramite:</p>
            <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
              <li>Email all'indirizzo fornito</li>
              <li>Avviso sul sito web</li>
              <li>Banner informativo al primo accesso successivo alla modifica</li>
            </ul>
            <p className="mt-3">Si consiglia di consultare periodicamente questa pagina per verificare eventuali aggiornamenti.</p>
            <p className="mt-2"><strong>Data di ultimo aggiornamento:</strong> 5 ottobre 2025</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-title text-foreground mb-3">12. Contatti</h2>
            <p>Per qualsiasi informazione o richiesta relativa al trattamento dei dati personali, è possibile contattare:</p>
            <div className="mt-3 p-4 bg-muted/50 rounded-lg">
              <p><strong>FB Parrucchieri</strong></p>
              <p>Via Urbano Rattazzi 105</p>
              <p>70043 Monopoli (BA)</p>
              <p>Email: <a href="mailto:barbertagliocorto@gmail.com" className="text-primary hover:underline">barbertagliocorto@gmail.com</a></p>
            </div>
          </section>

          <p className="text-sm text-muted-foreground pt-6 border-t border-border text-center">
            Ultimo aggiornamento: 5 ottobre 2025
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

