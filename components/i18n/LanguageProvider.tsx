'use client';

import { createContext, startTransition, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollTrigger } from '@/lib/gsap';
import { DEFAULT_LOCALE, DICTIONARIES, isLocale, LOCALE_STORAGE_KEY, LOCALES, type Dictionary, type Direction, type Locale } from '@/lib/i18n';
import { readRaw, writeRaw } from '@/lib/storage';

interface LanguageContextValue {
  locale: Locale;
  dir: Direction;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/** Layout effect on the client (attributes flip in the same frame as the new text), no-op warning-free on the server. */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Arabic (MSA, RTL) ⇄ French (LTR) without a reload.
 * - The page is statically rendered in Arabic; a saved choice is restored right after hydration.
 * - <html lang/dir> and the document title follow the active language.
 * - The switch is a React transition: the re-render of the translated tree is split into small
 *   chunks, so scrolling, Lenis and running animations keep their frames while it happens.
 * - ScrollTrigger re-measures once when the browser is idle (text heights change); nothing is re-fetched.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const applied = useRef<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const saved = readRaw(LOCALE_STORAGE_KEY);
    if (isLocale(saved) && saved !== DEFAULT_LOCALE) setLocaleState(saved);

    // Keep several open tabs on the same language.
    const onStorage = (e: StorageEvent) => {
      const next = e.newValue;
      if (e.key === LOCALE_STORAGE_KEY && isLocale(next)) startTransition(() => setLocaleState(next));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const html = document.documentElement;
    const { dir } = LOCALES[locale];
    if (html.lang !== locale) html.lang = locale;
    if (html.dir !== dir) html.dir = dir;
    if (applied.current === locale) return;
    applied.current = locale;
    document.title = DICTIONARIES[locale].meta.title;
    const refresh = () => ScrollTrigger.refresh();
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(refresh, { timeout: 800 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(refresh, 200);
    return () => clearTimeout(id);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    writeRaw(LOCALE_STORAGE_KEY, next);
    startTransition(() => setLocaleState(next));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({ locale, dir: LOCALES[locale].dir, t: DICTIONARIES[locale], setLocale }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLocale must be used inside <LanguageProvider>');
  return ctx;
}
