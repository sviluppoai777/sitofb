# 💈 Taglio Corto - Barber Shop Website

Un'applicazione web moderna per il barber shop "Taglio Corto" di Monopoli, costruita con Next.js 15 e Firebase.

## 🚀 Caratteristiche

- **🎨 Design Moderno**: UI responsive con Tailwind CSS e componenti Radix UI
- **📱 Mobile-First**: Ottimizzato per tutti i dispositivi
- **🔥 Firebase Backend**: Database real-time, autenticazione e hosting
- **📅 Sistema Prenotazioni**: Booking online con gestione disponibilità
- **👥 Gestione Team**: Profili barbieri con specializzazioni
- **🛡️ Admin Panel**: Dashboard completa per gestione appuntamenti
- **🔍 SEO Ottimizzato**: Meta tags, structured data e sitemap
- **🍪 GDPR Compliant**: Gestione cookie e privacy policy
- **⚡ Performance**: Lazy loading, caching e ottimizzazioni

## 🛠️ Stack Tecnologico

### Frontend
- **Next.js 15** - Framework React full-stack
- **React 18** - Libreria UI
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling utility-first
- **Radix UI** - Componenti accessibili
- **Framer Motion** - Animazioni
- **TanStack Query** - State management e caching

### Backend & Database
- **Firebase Firestore** - Database NoSQL
- **Firebase Auth** - Autenticazione
- **Firebase Functions** - Serverless functions
- **Firebase Hosting** - Hosting e CDN

### Servizi Esterni
- **Resend** - Invio email
- **Google Analytics** - Analytics
- **Google Maps** - Mappe integrate

## 📦 Installazione

### Prerequisiti
- Node.js 18+ 
- npm o yarn
- Account Firebase
- Account Resend (per email)

### Setup Locale

1. **Clona il repository**
```bash
git clone https://github.com/your-username/taglio-corto.git
cd taglio-corto
```

2. **Installa le dipendenze**
```bash
npm install
```

3. **Configura le variabili ambiente**
```bash
cp .env.example .env.local
```

Compila `.env.local` con le tue credenziali:
- Firebase configuration
- Resend API key
- Google Analytics ID

4. **Setup Firebase**
```bash
# Installa Firebase CLI
npm install -g firebase-tools

# Login a Firebase
firebase login

# Inizializza il progetto
firebase init
```

5. **Avvia il server di sviluppo**
```bash
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000) nel browser.

## 🏗️ Struttura Progetto

```
src/
├── app/                    # App Router (Next.js 13+)
│   ├── admin/             # Dashboard amministratore
│   ├── book/              # Sistema prenotazioni
│   ├── services/          # Pagina servizi
│   ├── team/              # Pagina team
│   └── api/               # API routes
├── components/            # Componenti React
│   ├── ui/               # Componenti UI base
│   ├── admin/            # Componenti admin
│   ├── booking/          # Componenti prenotazione
│   └── layout/           # Layout components
├── lib/                  # Utilities e configurazioni
│   ├── firebase.ts       # Config Firebase
│   ├── seo.ts           # Utilities SEO
│   └── firebaseService.ts # Servizi Firebase
├── types/               # Definizioni TypeScript
└── hooks/              # Custom React hooks
```

## 🚀 Deploy

### Firebase Hosting

1. **Build del progetto**
```bash
npm run build
```

2. **Deploy su Firebase**
```bash
firebase deploy
```

### Vercel (Alternativo)

1. **Connetti repository a Vercel**
2. **Configura variabili ambiente**
3. **Deploy automatico su push**

## 🔧 Configurazione

### Firebase Setup

1. **Crea progetto Firebase**
2. **Abilita servizi**:
   - Firestore Database
   - Authentication
   - Hosting
   - Functions

3. **Configura regole Firestore** (già incluse in `firestore.rules`)

4. **Setup Authentication**:
   - Email/Password
   - Google (opzionale)

### SEO Configuration

Il progetto include:
- **Metadata dinamici** per ogni pagina
- **Structured Data** (JSON-LD) per business
- **Sitemap.xml** automatico
- **Robots.txt** configurato
- **Open Graph** e Twitter Cards

### Analytics Setup

1. **Google Analytics 4**
2. **Google Search Console**
3. **Facebook Pixel** (opzionale)

## 📱 Funzionalità

### Per i Clienti
- 🏠 **Homepage** con presentazione servizi
- 👥 **Team** con profili barbieri
- 📅 **Prenotazione Online** semplificata
- 📱 **Mobile Responsive**
- 🔍 **SEO Ottimizzato**

### Per gli Amministratori
- 📊 **Dashboard** con statistiche
- 📅 **Gestione Appuntamenti**
- 👤 **Gestione Utenti**
- ⏰ **Gestione Orari**
- 📧 **Sistema Notifiche**

## 🛡️ Sicurezza

- **Firebase Rules** restrittive
- **Autenticazione** multi-fattore
- **Validazione** input lato client/server
- **HTTPS** obbligatorio
- **GDPR Compliance**

## 🎨 Personalizzazione

### Colori e Tema
Modifica `tailwind.config.js` per personalizzare:
- Palette colori
- Font
- Spacing
- Breakpoints

### Componenti UI
I componenti sono in `src/components/ui/` e utilizzano:
- Radix UI primitives
- Tailwind CSS
- Class Variance Authority

## 📈 Performance

- **Lighthouse Score**: 95+ su tutti i parametri
- **Core Web Vitals**: Ottimizzati
- **Bundle Size**: Minimizzato con tree-shaking
- **Images**: Ottimizzate con Next.js Image
- **Caching**: React Query + Firebase

## 🧪 Testing

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build test
npm run build
```

## 🤝 Contribuire

1. Fork del progetto
2. Crea feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push branch (`git push origin feature/AmazingFeature`)
5. Apri Pull Request

## 📄 Licenza

Questo progetto è sotto licenza MIT. Vedi `LICENSE` per dettagli.

## 📞 Supporto

- **Email**: barbertagliocorto@gmail.com
- **Telefono**: +39 328 009 6350
- **Indirizzo**: Via U. Rattazzi, 105, 70043 Monopoli BA

## 🙏 Ringraziamenti

- [Next.js](https://nextjs.org/) - Framework React
- [Firebase](https://firebase.google.com/) - Backend as a Service
- [Tailwind CSS](https://tailwindcss.com/) - CSS Framework
- [Radix UI](https://www.radix-ui.com/) - Componenti UI
- [Framer Motion](https://www.framer.com/motion/) - Animazioni

---

Sviluppato con ❤️ per Taglio Corto Barber Shop
