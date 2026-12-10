import type { Metadata, Viewport } from 'next';
import { Cairo, Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { SkipLink } from '@/components/SkipLink';
import sequence from '@/data/sequence.json';
import { ar } from '@/lib/i18n/ar';
import { CITY, SITE } from '@/lib/site';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' });

/** Server markup is Arabic; the language switcher swaps document.title client-side (lib/i18n). */
const title = ar.meta.title;
const description =
  `مارو والحوت، ياسا، كبسة دجاج وعصير بيصام طبيعي في ${CITY.ar}. اطلب عبر واتساب مع توصيل سريع حتى باب منزلك. ${SITE.cuisineFr} à ${CITY.labelFr} (${CITY.ar}).`;

/**
 * Absolute base for canonical / Open Graph URLs: NEXT_PUBLIC_SITE_URL when set (custom domain),
 * otherwise Vercel's production domain (system env, available at build time), then localhost.
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: '%s · Marouzine' },
  description,
  applicationName: 'Marouzine',
  keywords: ['Marouzine', 'مارو زين', 'مارو والحوت', 'Riz au poisson', 'Thieboudienne', 'كبسة', 'Kabsa', 'Yassa', 'بيصام', 'Bissap', 'العيون', 'مدينة العيون', 'Laayoune', 'Laâyoune', 'livraison', 'توصيل'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ar_MA',
    alternateLocale: ['fr_MA'],
    siteName: 'Marouzine — مارو زين',
    title,
    description,
  },
  twitter: { card: 'summary_large_image', title, description },
};

export const viewport: Viewport = {
  themeColor: '#050505',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const restaurantJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: `${SITE.name} — ${SITE.nameAr}`,
  description: `${SITE.cuisineFr} — ${CITY.labelFr}`,
  servesCuisine: ['African', 'Senegalese', 'Kabsa'],
  priceRange: '10–360 MAD',
  telephone: '+212700931388',
  address: {
    '@type': 'PostalAddress',
    streetAddress: SITE.address.fr,
    addressLocality: CITY.fr,
    postalCode: '70000',
    addressCountry: 'MA',
  },
  geo: { '@type': 'GeoCoordinates', latitude: SITE.address.geo.lat, longitude: SITE.address.geo.lng },
  hasMap: SITE.mapsUrl,
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: SITE.hours.openLabel,
      closes: SITE.hours.closeLabel,
    },
  ],
  sameAs: [SITE.socials.instagram, SITE.socials.facebook],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${inter.variable} ${cairo.variable}`} suppressHydrationWarning>
      <head>
        {/* First frame of the hero sequence — same URL + variant rule as DishScrollCanvas, which
            downloads frames with fetch() (decoded off the main thread), hence as="fetch". */}
        {sequence.frameCount > 0 ? (
          <>
            <link
              rel="preload"
              as="fetch"
              crossOrigin="anonymous"
              type="image/webp"
              href={`${sequence.variants.desktop.path}/frame_0.webp?v=${sequence.version}`}
              media="(min-width: 768px) and (min-height: 520px)"
              fetchPriority="high"
            />
            <link
              rel="preload"
              as="fetch"
              crossOrigin="anonymous"
              type="image/webp"
              href={`${sequence.variants.mobile.path}/frame_0.webp?v=${sequence.version}`}
              media="(max-width: 767px), (max-height: 519px)"
              fetchPriority="high"
            />
          </>
        ) : null}
      </head>
      <body className="min-h-svh bg-void font-sans text-white/70 antialiased">
        <Providers>
          <SkipLink />
          {children}
        </Providers>
        {/* Static, build-time data only; "<" is escaped so the JSON can never close the script tag. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd).replace(/</g, '\\u003c') }} />
      </body>
    </html>
  );
}
