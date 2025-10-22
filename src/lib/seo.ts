import type { Metadata } from 'next';

export interface SEOData {
  title: string;
  description: string;
  keywords?: string[];
  canonical?: string;
  ogImage?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://tagliocortoweb-21825.web.app';

export const defaultSEO: SEOData = {
  title: 'FB Parrucchieri - Salone di Bellezza Monopoli | Taglio Capelli Professionale',
  description: 'Salone di parrucchieri professionale a Monopoli. Taglio capelli, acconciature e servizi per matrimoni. Prenota online il tuo appuntamento. Via U. Rattazzi, 105.',
  keywords: [
    'parrucchieri monopoli',
    'taglio capelli monopoli',
    'acconciature monopoli',
    'parrucchiere monopoli',
    'fb parrucchieri',
    'matrimonio parrucchiere',
    'via rattazzi monopoli'
  ],
  ogImage: '/herotaglio.png',
  type: 'website'
};

export function generateMetadata(seoData: Partial<SEOData> = {}): Metadata {
  const data = { ...defaultSEO, ...seoData };
  
  return {
    title: data.title,
    description: data.description,
    keywords: data.keywords?.join(', '),
    
    // Open Graph
    openGraph: {
      title: data.title,
      description: data.description,
      url: data.canonical ? `${baseUrl}${data.canonical}` : baseUrl,
      siteName: 'FB Parrucchieri',
      images: [
        {
          url: `${baseUrl}${data.ogImage}`,
          width: 1200,
          height: 630,
          alt: data.title,
        }
      ],
      locale: 'it_IT',
      type: data.type || 'website',
    },
    
    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title: data.title,
      description: data.description,
      images: [`${baseUrl}${data.ogImage}`],
      creator: '@fbparrucchieri',
    },
    
    // Canonical URL
    alternates: {
      canonical: data.canonical ? `${baseUrl}${data.canonical}` : baseUrl,
    },
    
    // Robots
    robots: {
      index: !data.noIndex,
      follow: !data.noIndex,
      googleBot: {
        index: !data.noIndex,
        follow: !data.noIndex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    
    // Verification
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
    },
    
    // Additional metadata
    category: 'Beauty & Personal Care',
    classification: 'Barber Shop',
    
    // Geo metadata
    other: {
      'geo.region': 'IT-BA',
      'geo.placename': 'Monopoli',
      'geo.position': '40.9525289;17.2967522',
      'ICBM': '40.9525289, 17.2967522',
    },
  };
}

export const businessStructuredData = {
  "@context": "https://schema.org",
  "@type": "HairSalon",
  "name": "FB Parrucchieri",
  "description": "Salone di parrucchieri professionale a Monopoli specializzato in tagli, acconciature e servizi per matrimoni.",
  "url": baseUrl,
  "logo": `${baseUrl}/apptaglio16.png`,
  "image": `${baseUrl}/herotaglio.png`,
  "telephone": "+393280096350",
  "email": "barbertagliocorto@gmail.com",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+393280096350",
    "contactType": "customer service",
    "email": "tagliocortomonopoli@pec.it",
    "availableLanguage": "Italian"
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Via U. Rattazzi, 105",
    "addressLocality": "Monopoli",
    "addressRegion": "Puglia",
    "postalCode": "70043",
    "addressCountry": "IT"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 40.9525289,
    "longitude": 17.2967522
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "07:00",
      "closes": "19:00"
    },
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": "Saturday",
      "opens": "07:00",
      "closes": "18:00"
    }
  ],
  "priceRange": "€€",
  "currenciesAccepted": "EUR",
  "paymentAccepted": "Cash, Credit Card",
  "sameAs": [
    "https://www.facebook.com/tagliocortoacconciature/?locale=it_IT",
    "https://www.instagram.com/tagliocorto_/",
    "https://g.page/r/CRU0vsDA2FwpEBM"
  ],
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Servizi Barber",
    "itemListElement": [
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Taglio Capelli",
          "description": "Un taglio classico o moderno, su misura per te."
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Modellatura Barba",
          "description": "Definizione e cura della barba per un look impeccabile."
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Combo Taglio + Barba",
          "description": "Il pacchetto completo per un rinnovamento totale del look."
        }
      }
    ]
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "reviewCount": "50",
    "bestRating": "5",
    "worstRating": "1"
  }
};

export const breadcrumbStructuredData = (items: Array<{name: string, url: string}>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": items.map((item, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": item.name,
    "item": `${baseUrl}${item.url}`
  }))
});
