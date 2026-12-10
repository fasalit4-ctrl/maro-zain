import { ar, type Dictionary } from './ar';
import type { Locale } from './config';
import { fr } from './fr';

export * from './config';
export type { Dictionary };

/** Both dictionaries are tiny (a few kB of strings), so they ship together: switching needs no request. */
export const DICTIONARIES: Record<Locale, Dictionary> = { ar, fr };
