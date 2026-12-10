'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/components/i18n/LanguageProvider';
import { computeOpenStatus, getLocalClock, type OpenStatus } from './hours';

export interface LocalizedOpenStatus extends OpenStatus {
  label: string;
  detail: string;
}

/**
 * Reactive media query. False during SSR and the first client render, unless
 * `readInitial` is set (only for client-only components, to avoid hydration mismatches).
 */
export function useMediaQuery(query: string, readInitial = false) {
  const [matches, setMatches] = useState(() => (readInitial && typeof window !== 'undefined' ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/**
 * Live open/closed status in Laayoune time, worded in the active language. Null until mounted
 * (avoids an SSR/client mismatch), then refreshed every 30 s and whenever the tab becomes visible again.
 */
export function useOpenStatus(): LocalizedOpenStatus | null {
  const status = useRawOpenStatus();
  const { t } = useLocale();
  return useMemo(() => {
    if (!status) return null;
    const label = status.isOpen ? (status.closingSoon ? t.status.closingSoon : t.status.open) : status.state.kind === 'closed' ? t.status.closed : t.status.closedNow;
    return { ...status, label, detail: t.status.detail(status.state) };
  }, [status, t]);
}

function useRawOpenStatus(): OpenStatus | null {
  const [status, setStatus] = useState<OpenStatus | null>(null);
  useEffect(() => {
    const update = () => setStatus(computeOpenStatus(getLocalClock()));
    update();
    const id = window.setInterval(update, 30_000);
    const onVisible = () => document.visibilityState === 'visible' && update();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return status;
}
