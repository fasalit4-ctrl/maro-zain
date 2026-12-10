'use client';

import { PHONES, SITE, telHref } from '@/lib/site';
import { CityName } from './CityName';
import { useLocale } from './i18n/LanguageProvider';
import { FacebookIcon, InstagramIcon } from './icons/BrandIcons';
import { Logo } from './Logo';

export function Footer() {
  const { t, locale } = useLocale();
  const fr = locale === 'fr';
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/[0.06] pb-36 pt-14">
      <div className="container grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={56} />
            <div>
              <p className="text-xl font-extrabold text-white/95">{SITE.nameAr}</p>
              <p lang="fr" dir="ltr" className="font-latin text-xs font-semibold tracking-[0.25em] text-white/50 rtl:text-end">
                MAROUZINE
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">{fr ? SITE.taglineFr : SITE.tagline}</p>
          {/* The other language underneath, aligned to the same start edge. */}
          {fr ? (
            <p lang="ar" dir="rtl" className="mt-1 max-w-sm text-end font-arabic text-xs text-white/45">
              {SITE.tagline}
            </p>
          ) : (
            <p lang="fr" dir="ltr" className="mt-1 max-w-sm text-end font-latin text-xs text-white/45">
              {SITE.cuisineFr} — <CityName variant="paren" />
            </p>
          )}
        </div>

        <nav aria-label={t.footer.linksLabel}>
          <p className="text-sm font-bold text-white/85">{t.footer.links}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-white/60">
            <li>
              <a href="#menu" className="transition-colors hover:text-white">
                {t.footer.menu}
              </a>
            </li>
            <li>
              <a href="#info" className="transition-colors hover:text-white">
                {t.footer.hours}
              </a>
            </li>
            <li>
              <a href="#location" className="transition-colors hover:text-white">
                {t.footer.location}
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <p className="text-sm font-bold text-white/85">{t.footer.contact}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-white/60">
            {Object.values(PHONES).map((line) => (
              <li key={line.id}>
                <a href={telHref(line)} dir="ltr" className="font-latin tabular-nums transition-colors hover:text-white">
                  {line.display}
                </a>
              </li>
            ))}
            <li>
              {fr ? SITE.address.shortFr : SITE.address.short}
              <span className="mt-0.5 block text-xs text-white/45">
                <CityName />
              </span>
            </li>
          </ul>
          <div className="mt-4 flex gap-2">
            <a
              href={SITE.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.instagram}
              className="tactile-icon grid h-11 w-11 place-items-center rounded-full border border-white/10 text-white/70 hover:border-white/25 hover:bg-white/[0.05] hover:text-white"
            >
              <InstagramIcon size={18} />
            </a>
            <a
              href={SITE.socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.facebook}
              className="tactile-icon grid h-11 w-11 place-items-center rounded-full border border-white/10 text-white/70 hover:border-white/25 hover:bg-white/[0.05] hover:text-white"
            >
              <FacebookIcon size={18} />
            </a>
          </div>
        </div>
      </div>
      <div className="container mt-12 flex flex-col items-center justify-between gap-2 border-t border-white/[0.06] pt-6 text-xs text-white/45 sm:flex-row">
        <p>
          © <span className="font-latin tabular-nums">{year}</span> {fr ? SITE.name : SITE.nameAr} —{' '}
          <span lang={fr ? 'ar' : 'fr'}>{fr ? SITE.nameAr : SITE.name}</span>. {t.footer.rights}
        </p>
        <p>
          <CityName /> · {t.footer.country}
        </p>
      </div>
    </footer>
  );
}
