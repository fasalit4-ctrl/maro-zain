export type Locale = 'ar' | 'fr';
export type Direction = 'rtl' | 'ltr';

/** Server markup is rendered in Arabic; a saved French preference is applied right after hydration. */
export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALE_STORAGE_KEY = 'marouzine:lang:v1';

export const LOCALES: Record<Locale, { dir: Direction; /** Toggle label */ short: string; /** Full name, in its own language */ name: string }> = {
  ar: { dir: 'rtl', short: 'عربي', name: 'العربية الفصحى' },
  fr: { dir: 'ltr', short: 'FR', name: 'Français' },
};

export const LOCALE_ORDER: Locale[] = ['ar', 'fr'];

export const isLocale = (value: unknown): value is Locale => value === 'ar' || value === 'fr';

/** The other language — used for the secondary (bilingual) line under names and badges. */
export const otherLocale = (locale: Locale): Locale => (locale === 'ar' ? 'fr' : 'ar');
