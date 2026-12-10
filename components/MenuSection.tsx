'use client';

import { Bike, CupSoda, Search, SearchX, Users, UtensilsCrossed, X } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { CATEGORIES, categoryLabel, itemHasPerk, MENU, perkLabel, type CategoryFilter, type Perk } from '@/data/menu';
import { cn } from '@/lib/cn';
import { otherLocale } from '@/lib/i18n';
import { matchesQuery } from '@/lib/search';
import { SITE } from '@/lib/site';
import { useLocale } from './i18n/LanguageProvider';
import { DishCard } from './menu/DishCard';
import { AmbientBackdrop } from './motion/AmbientBackdrop';
import { BlurText } from './motion/BlurText';
import { Reveal } from './motion/Reveal';
import { ShimmerBadge } from './motion/ShimmerBadge';
import { SplitTextReveal } from './motion/SplitTextReveal';

const QUICK_FILTERS: { perk: Perk; icon: ReactNode }[] = [
  { perk: 'free-delivery', icon: <Bike size={15} /> },
  { perk: 'bissam', icon: <CupSoda size={15} /> },
  { perk: 'family', icon: <Users size={15} /> },
];

export function MenuSection() {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [perk, setPerk] = useState<Perk | null>(null);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const { t, locale } = useLocale();
  /** After the first filter interaction, re-mounted cards animate in even though they are on screen. */
  const interacted = useRef(false);

  const counts = useMemo(() => {
    const c: Record<CategoryFilter, number> = { all: MENU.length, maro: 0, kabsa: 0, drinks: 0 };
    for (const item of MENU) c[item.category] += 1;
    return c;
  }, []);

  const items = useMemo(
    () =>
      MENU.filter((item) => {
        if (category !== 'all' && item.category !== category) return false;
        if (perk && !itemHasPerk(item, perk)) return false;
        return matchesQuery(
          // Both languages are always searchable, whatever the interface language.
          [item.name, item.nameFr, item.description, item.descriptionFr, ...(item.keywords ?? []), ...item.variants.flatMap((v) => [v.label, v.labelFr])],
          deferredQuery,
        );
      }),
    [category, perk, deferredQuery],
  );

  const pickCategory = (id: CategoryFilter) => {
    interacted.current = true;
    setCategory(id);
  };
  const togglePerk = (p: Perk) => {
    interacted.current = true;
    setPerk((current) => (current === p ? null : p));
  };

  const resetFilters = () => {
    interacted.current = true;
    setCategory('all');
    setPerk(null);
    setQuery('');
  };

  return (
    <section id="menu" aria-labelledby="menu-title" className="relative isolate scroll-mt-24 py-20 sm:py-28">
      <AmbientBackdrop tone="saffron" />

      <div className="container">
        <header className="mx-auto max-w-3xl text-center">
          <ShimmerBadge icon={<UtensilsCrossed size={14} />}>
            {t.menu.badge} · <span lang={otherLocale(locale)}>{t.menu.badgeAlt}</span>
          </ShimmerBadge>
          <SplitTextReveal
            id="menu-title"
            text={t.menu.title}
            highlight={t.menu.highlight}
            className="mt-5 text-4xl font-extrabold leading-[1.2] text-white/95 sm:text-5xl lg:text-6xl"
          />
          <BlurText text={t.menu.intro} className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-white/70 sm:text-lg" />
        </header>

        {/* Controls */}
        <Reveal className="mt-12 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* py/-my keeps hover scale and focus rings from being clipped by the scroll container. */}
          <div role="group" aria-label={t.menu.categoriesLabel} className="no-scrollbar -mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCategory(cat.id)}
                  className={cn(
                    'tactile inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-pill border px-4 text-sm font-semibold',
                    active
                      ? 'glint border-primary bg-primary text-primary-on shadow-glow'
                      : 'border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:bg-white/[0.07] hover:text-white',
                  )}
                >
                  {categoryLabel(cat, locale)}
                  <span
                    className={cn(
                      'grid h-5 min-w-5 place-items-center rounded-full px-1 font-latin text-[11px] font-bold tabular-nums transition-colors duration-200',
                      active ? 'bg-primary-on/15' : 'bg-white/10 text-white/60',
                    )}
                  >
                    {counts[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="menu-search" className="sr-only">
              {t.menu.searchLabel}
            </label>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-white/50" />
            <input
              id="menu-search"
              type="search"
              inputMode="search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.menu.searchPlaceholder}
              className="field h-12 pe-11 ps-11"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.menu.clearSearch}
                className="tactile-icon absolute end-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 animate-fade-up place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </Reveal>

        <Reveal delay={80} className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 py-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-xs font-medium text-white/55">{t.menu.quickFilter}</span>
          {QUICK_FILTERS.map(({ perk: p, icon }) => {
            const active = perk === p;
            return (
              <button
                key={p}
                type="button"
                aria-pressed={active}
                onClick={() => togglePerk(p)}
                className={cn(
                  'tactile inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill border px-3.5 text-xs font-semibold',
                  active ? 'border-primary/60 bg-primary/15 text-white' : 'border-white/10 text-white/70 hover:border-white/25 hover:bg-white/[0.05] hover:text-white',
                )}
              >
                <span aria-hidden="true" className={cn('transition-colors duration-200', active ? 'text-primary-soft' : 'text-white/50')}>
                  {icon}
                </span>
                {perkLabel(p, locale)}
              </button>
            );
          })}
        </Reveal>

        <p className="sr-only" role="status" aria-live="polite">
          {t.menu.results(items.length)}
        </p>

        {/* Grid */}
        {items.length ? (
          <div key={`${category}-${perk ?? 'all'}`} className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <DishCard key={item.id} item={item} index={i} appear={interacted.current} />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex animate-fade-up flex-col items-center gap-4 rounded-card border border-dashed border-white/15 px-6 py-16 text-center">
            <SearchX size={36} className="text-white/35" aria-hidden="true" />
            <div>
              <p className="text-lg font-bold text-white/90">{t.menu.emptyTitle}</p>
              <p className="mt-1 text-sm text-white/60">{t.menu.emptyBody}</p>
            </div>
            <button type="button" onClick={resetFilters} className="btn-ghost h-11">
              {t.menu.showAll}
            </button>
          </div>
        )}

        <p className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-white/60">
          <Bike size={16} className="text-primary-soft" aria-hidden="true" />
          {/* Explicit spaces: flex gaps only space the layout, screen readers and copy need real ones. */}
          {t.menu.deliveryBefore}{' '}
          <span dir="ltr" className="font-latin font-semibold tabular-nums text-white/80">
            {SITE.delivery.fee} DH
          </span>{' '}
          {t.menu.deliveryAfter}
        </p>
      </div>
    </section>
  );
}
