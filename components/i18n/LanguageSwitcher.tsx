'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { LOCALE_ORDER, LOCALES } from '@/lib/i18n';
import { useLocale } from './LanguageProvider';

/**
 * Two-option segmented toggle (عربي | FR). The control keeps a fixed left-to-right order in both
 * page directions, so its thumb simply slides — a single transform transition, no layout work.
 * Each option's accessible name starts with its visible label ("FR — Français").
 * The thumb follows a local, urgent `target` state: it starts sliding on the tap's own frame
 * (compositor-driven), while the page re-renders in a React transition.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLocale();
  const [target, setTarget] = useState(locale);
  // Follow changes that did not come from this control (saved preference, another tab).
  useEffect(() => setTarget(locale), [locale]);
  const activeIndex = LOCALE_ORDER.indexOf(target);

  return (
    <div
      role="group"
      aria-label={t.lang.group}
      dir="ltr"
      className={cn('relative grid h-11 shrink-0 grid-cols-2 rounded-pill border border-white/10 bg-white/[0.06] p-1', className)}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-pill bg-primary shadow-glow transition-transform duration-300 ease-out-expo"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {LOCALE_ORDER.map((code) => {
        const active = code === target;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            dir={LOCALES[code].dir}
            aria-pressed={active}
            title={LOCALES[code].name}
            onClick={() => {
              if (active) return;
              setTarget(code);
              setLocale(code);
            }}
            className={cn(
              'tactile relative z-10 grid min-w-11 cursor-pointer place-items-center rounded-pill px-2.5 text-xs font-bold transition-colors duration-200',
              code === 'ar' ? 'font-arabic' : 'font-latin tracking-wider',
              active ? 'text-primary-on' : 'text-white/65 hover:text-white',
            )}
          >
            {LOCALES[code].short}
            <span className="sr-only"> — {LOCALES[code].name}</span>
          </button>
        );
      })}
    </div>
  );
}
