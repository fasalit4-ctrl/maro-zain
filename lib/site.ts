/**
 * Single source of truth for restaurant facts (phones, hours, address, links).
 * Change a number or an opening hour here and it updates everywhere on the site.
 */

export type PhoneLineId = 'primary' | 'secondary';

export interface PhoneLine {
  id: PhoneLineId;
  /** Formatted the way Marouzine prints it on its posters. */
  display: string;
  local: string;
  /** E.164 without "+" — the format wa.me expects. */
  intl: string;
}

export const PHONES: Record<PhoneLineId, PhoneLine> = {
  primary: { id: 'primary', display: '07.00.93.13.88', local: '0700931388', intl: '212700931388' },
  secondary: { id: 'secondary', display: '06.30.06.61.18', local: '0630066118', intl: '212630066118' },
};

/**
 * City naming rule: wherever "Laayoune" is shown, its local name sits right next to it —
 * «مدينة العيون» in Arabic, "Ville de Laâyoune" in French.
 * Use CITY (or <CityName /> in JSX) instead of typing the city by hand.
 */
export const CITY = {
  fr: 'Laayoune',
  ar: 'مدينة العيون',
  /** French for «مدينة العيون». */
  frCity: 'Ville de Laâyoune',
  /** "Laayoune — مدينة العيون" */
  label: 'Laayoune — مدينة العيون',
  /** "Laayoune (مدينة العيون)" */
  inline: 'Laayoune (مدينة العيون)',
  /** "Laayoune — Ville de Laâyoune" */
  labelFr: 'Laayoune — Ville de Laâyoune',
} as const;

export const SITE = {
  name: 'Marouzine',
  nameAr: 'مارو زين',
  tagline: 'نكهة المطبخ الأفريقي الأصيل والكبسة في قلب مدينة العيون',
  taglineFr: 'La saveur de la cuisine africaine authentique et de la Kabsa, au cœur de Laayoune — Ville de Laâyoune',
  /** Short French descriptor (SEO, structured data). */
  cuisineFr: 'Cuisine africaine authentique & Kabsa',
  rating: { value: 4.4, count: 16, source: 'Google' },
  address: {
    ar: 'حي العودة (حي الجامع)، قرب الصيدلية، مدينة العيون 70000',
    short: 'حي العودة (حي الجامع)',
    shortFr: 'Hay El Aouda (Hay Jamaa)',
    /** Street part only — the city is rendered with CITY next to it. */
    fr: 'Hay El Aouda (Hay Jamaa), près de la pharmacie',
    postalCode: '70000',
    plusCode: '4RPM+GC',
    geo: { lat: 27.1362539, lng: -13.1664029 },
  },
  mapsUrl:
    'https://www.google.com/maps/place/Marouzine+%D9%85%D8%A7%D8%B1%D9%88+%D8%B2%D9%8A%D9%86%E2%80%AD/@27.1362539,-13.1664029,1026m/data=!3m2!1e3!4b1!4m6!3m5!1s0xc370dc6234b4307:0xffef39ed3c44120a!8m2!3d27.1362539!4d-13.1664029!16s%2Fg%2F11vzch5ydx',
  /** Interface language is appended at render time (&hl=ar / &hl=fr). */
  mapsEmbedUrl: 'https://www.google.com/maps?q=27.1362539,-13.1664029&z=17&output=embed',
  socials: {
    instagram: 'https://www.instagram.com/marouzine/',
    facebook: 'https://www.facebook.com/marouzine1/',
  },
  hours: {
    timeZone: 'Africa/Casablanca',
    /** 0 = Sunday … 6 = Saturday */
    closedDays: [1] as number[],
    openMinutes: 12 * 60,
    closeMinutes: 23 * 60 + 30,
    openLabel: '12:00',
    closeLabel: '23:30',
  },
  delivery: {
    /** Flat fee applied once per order when no item includes free delivery. */
    fee: 7,
  },
} as const;

export const telHref = (line: PhoneLine) => `tel:+${line.intl}`;

export const waHref = (line: PhoneLine, text?: string) =>
  `https://wa.me/${line.intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
