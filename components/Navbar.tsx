'use client';

import { ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { PHONES, waHref } from '@/lib/site';
import { useCart } from './cart/CartProvider';
import { useLocale } from './i18n/LanguageProvider';
import { LanguageSwitcher } from './i18n/LanguageSwitcher';
import { WhatsAppIcon } from './icons/BrandIcons';
import { Logo } from './Logo';
import { useSmoothScroll } from './motion/LenisProvider';
import { OpenStatusBadge } from './OpenStatusBadge';

const LINKS = [
  { href: '#menu', key: 'menu' },
  { href: '#info', key: 'hours' },
  { href: '#location', key: 'location' },
] as const;

export function Navbar() {
  const { totals, openDrawer, addPulse, hydrated } = useCart();
  const { t } = useLocale();
  const { scrollTo } = useSmoothScroll();
  const [scrolled, setScrolled] = useState(false);

  // One IntersectionObserver on a sentinel instead of a per-frame scroll subscription.
  useEffect(() => {
    const sentinel = document.getElementById('nav-sentinel');
    if (!sentinel) return;
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  const count = hydrated ? totals.itemCount : 0;

  return (
    <>
      <div id="nav-sentinel" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-6" />
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
        <nav
          aria-label={t.nav.label}
          className={cn(
            // Solid tint on phones; the backdrop blur (re-computed every scroll frame over the
            // canvas) is kept for larger screens only.
            'mx-auto flex h-[var(--nav-height)] max-w-6xl items-center justify-between gap-2 rounded-pill border px-2 ps-2 transition-[background-color,border-color,box-shadow] duration-500 sm:gap-3',
            scrolled
              ? 'border-white/10 bg-void/90 shadow-float md:bg-void/70 md:backdrop-blur-md'
              : 'border-white/[0.06] bg-void/50 md:bg-void/30 md:backdrop-blur-sm',
          )}
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollTo(0, { offset: 0 });
            }}
            className="tactile flex items-center gap-2.5 rounded-pill py-1 pe-2"
            aria-label={t.nav.home}
          >
            <Logo size={44} priority />
            <span className="flex flex-col leading-none">
              <span className="font-arabic text-base font-extrabold text-white/95">مارو زين</span>
              <span lang="fr" dir="ltr" className="mt-1 font-latin text-[10px] font-semibold tracking-[0.28em] text-white/55">
                MAROUZINE
              </span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo(link.href);
                  }}
                  className="relative rounded-pill px-4 py-2 text-sm font-medium text-white/70 transition-colors duration-200 after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-center after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-out-expo hover:bg-white/[0.06] hover:text-white hover:after:scale-x-100"
                >
                  {t.nav.links[link.key]}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <OpenStatusBadge className="hidden lg:inline-flex" />
            <LanguageSwitcher />
            <a
              href={waHref(PHONES.primary, t.quickWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile glint hidden h-11 items-center gap-2 rounded-pill bg-whatsapp px-4 text-sm font-bold text-whatsapp-on hover:brightness-110 sm:inline-flex"
            >
              <WhatsAppIcon size={18} />
              {t.nav.whatsapp}
            </a>
            <button
              type="button"
              onClick={openDrawer}
              aria-label={t.nav.cart(count)}
              className="tactile-icon relative grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/90 hover:border-white/20 hover:bg-white/10"
            >
              <ShoppingBag size={20} aria-hidden="true" />
              {count > 0 ? (
                <>
                  {/* The ring replays on each add; the count pops whenever it changes (add, drawer, other tab). */}
                  {addPulse ? (
                    <span
                      key={`ring-${addPulse.tick}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 animate-ring-burst rounded-full border-2 border-primary/70"
                    />
                  ) : null}
                  <span
                    key={count}
                    aria-hidden="true"
                    className="absolute -end-1 -top-1 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-on tabular-nums"
                  >
                    {count}
                  </span>
                </>
              ) : null}
            </button>
          </div>
        </nav>
      </header>
    </>
  );
}
