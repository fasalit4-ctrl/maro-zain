'use client';

import { cn } from '@/lib/cn';
import { CITY } from '@/lib/site';
import { useLocale } from './i18n/LanguageProvider';

interface CityNameProps {
  /** dash: "Laayoune — مدينة العيون" · paren: "Laayoune (مدينة العيون)" */
  variant?: 'dash' | 'paren';
  className?: string;
}

/**
 * The city label: "Laayoune" always paired with its local name —
 * «مدينة العيون» in Arabic, "Ville de Laâyoune" in French.
 * Each part sits in its own <bdi> so the pair keeps its order inside RTL and LTR sentences.
 */
export function CityName({ variant = 'dash', className }: CityNameProps) {
  const { locale } = useLocale();
  const fr = locale === 'fr';
  return (
    <span className={cn('whitespace-nowrap', className)}>
      <bdi lang="fr" className="font-latin">
        {CITY.fr}
      </bdi>
      {variant === 'dash' ? ' — ' : ' ('}
      {fr ? (
        <bdi lang="fr" className="font-latin">
          {CITY.frCity}
        </bdi>
      ) : (
        <bdi lang="ar" className="font-arabic">
          {CITY.ar}
        </bdi>
      )}
      {variant === 'paren' ? ')' : null}
    </span>
  );
}
