'use client';

import { Check, Clock, Copy, ExternalLink, MapPin, Navigation, Phone, Star } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useOpenStatus } from '@/lib/hooks';
import { WEEK_SCHEDULE } from '@/lib/hours';
import { otherLocale } from '@/lib/i18n';
import { CITY, PHONES, SITE, telHref, waHref } from '@/lib/site';
import { CityName } from './CityName';
import { useLocale } from './i18n/LanguageProvider';
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from './icons/BrandIcons';
import { AmbientBackdrop } from './motion/AmbientBackdrop';
import { BlurText } from './motion/BlurText';
import { Reveal } from './motion/Reveal';
import { ShimmerBadge } from './motion/ShimmerBadge';
import { SplitTextReveal } from './motion/SplitTextReveal';
import { OpenStatusBadge } from './OpenStatusBadge';

function Card({
  className,
  children,
  id,
  labelledBy,
  delay = 0,
}: {
  className?: string;
  children: ReactNode;
  id?: string;
  labelledBy?: string;
  delay?: number;
}) {
  // Solid surface instead of backdrop-blur: the blur was re-computed every frame over the drifting glows.
  return (
    <Reveal
      as="article"
      id={id}
      delay={delay}
      aria-labelledby={labelledBy}
      className={cn(
        'relative overflow-hidden rounded-card border border-white/[0.07] bg-surface/90 shadow-card transition-[border-color] duration-300 hover:border-white/[0.13]',
        className,
      )}
    >
      {children}
    </Reveal>
  );
}

function CardTitle({ id, icon, children }: { id: string; icon: ReactNode; children: ReactNode }) {
  return (
    <h3 id={id} className="flex items-center gap-2.5 text-lg font-extrabold text-white/95">
      <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-primary-soft">
        {icon}
      </span>
      {children}
    </h3>
  );
}

/** Click-to-load map: no Google Maps JavaScript until the visitor asks for it. */
function MapFacade() {
  const [loaded, setLoaded] = useState(false);
  const { t, locale } = useLocale();
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-sunken sm:aspect-[21/9] lg:aspect-[16/8]">
      {loaded ? (
        <iframe
          title={t.info.mapTitle}
          src={`${SITE.mapsEmbedUrl}&hl=${locale}`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="absolute inset-0 h-full w-full border-0 [filter:invert(0.92)_hue-rotate(180deg)_saturate(0.7)]"
          allowFullScreen
        />
      ) : (
        <>
          <div aria-hidden="true" className="bg-map-streets absolute inset-0 opacity-60" />
          <div aria-hidden="true" className="absolute left-1/2 top-[46%] h-12 w-12 -translate-x-1/2 -translate-y-1/2">
            <span className="absolute inset-0 animate-pulse-dot rounded-full bg-primary/40" />
            <span className="relative grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-on shadow-glow">
              <MapPin size={24} />
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-surface via-surface/70 to-transparent p-4 pt-12">
            <p className="text-xs text-white/60">
              <span dir="ltr" className="font-latin tabular-nums">
                {SITE.address.geo.lat.toFixed(4)}°N, {Math.abs(SITE.address.geo.lng).toFixed(4)}°W
              </span>
            </p>
            <button type="button" onClick={() => setLoaded(true)} className="btn-ghost h-10 px-4 text-sm">
              {t.info.showMap}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={label} dir="ltr">
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block h-5 w-5" aria-hidden="true">
            <Star size={20} className="absolute inset-0 text-white/20" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={20} className="fill-primary text-primary" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function InfoSection() {
  const status = useOpenStatus();
  const { t, locale } = useLocale();
  const fr = locale === 'fr';
  const [copied, setCopied] = useState(false);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(
        fr
          ? `${SITE.name} — ${SITE.address.fr}, ${CITY.labelFr} ${SITE.address.postalCode}`
          : `${SITE.nameAr} — ${SITE.address.ar}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked — the address stays selectable on the page */
    }
  };

  return (
    <section id="info" aria-labelledby="info-title" className="relative isolate scroll-mt-24 py-20 sm:py-28">
      <AmbientBackdrop tone="hibiscus" />

      <div className="container">
        <header className="max-w-2xl">
          <ShimmerBadge tone="hibiscus" icon={<MapPin size={14} />}>
            {t.info.badge} · <span lang={otherLocale(locale)}>{t.info.badgeAlt}</span>
          </ShimmerBadge>
          <SplitTextReveal
            id="info-title"
            text={t.info.title}
            highlight={t.info.highlight}
            highlightClassName="text-hibiscus-soft"
            className="mt-5 text-4xl font-extrabold leading-[1.2] text-white/95 sm:text-5xl"
          />
          <BlurText text={t.info.intro} className="mt-4 text-pretty text-base leading-relaxed text-white/70 sm:text-lg" />
        </header>

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Hours */}
          <Card className="p-6 sm:p-7 lg:col-span-5" labelledBy="hours-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle id="hours-title" icon={<Clock size={18} />}>
                {t.info.hoursTitle}
              </CardTitle>
              <OpenStatusBadge size="md" />
            </div>
            <p className="mt-3 min-h-5 text-sm text-white/60">{status?.detail ?? ' '}</p>
            <ul className="mt-5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-white/[0.02]">
              {WEEK_SCHEDULE.map((row) => {
                const today = status?.day === row.day;
                return (
                  <li
                    key={row.day}
                    aria-current={today ? 'date' : undefined}
                    className={cn('flex items-center justify-between px-4 py-3 text-sm', today && 'bg-primary/[0.08]')}
                  >
                    <span className={cn('flex items-center gap-2 font-semibold', today ? 'text-white' : 'text-white/75')}>
                      {t.days[row.day]}
                      {today ? <span className="rounded-pill bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary-soft">{t.info.today}</span> : null}
                    </span>
                    {row.hours ? (
                      <span className="font-latin tabular-nums text-white/80" dir="ltr">
                        {row.hours}
                      </span>
                    ) : (
                      <span className="font-semibold text-hibiscus-soft">{t.status.closed}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Location */}
          <Card id="location" className="scroll-mt-24 lg:col-span-7" labelledBy="location-title" delay={90}>
            <MapFacade />
            <div className="p-6 sm:p-7">
              <CardTitle id="location-title" icon={<MapPin size={18} />}>
                {t.info.locationTitle}
              </CardTitle>
              {/* Primary line in the page language; the other language below, aligned to the same start edge. */}
              <address className="mt-4 not-italic">
                {fr ? (
                  <>
                    <p className="text-base font-semibold leading-relaxed text-white/90">
                      {SITE.address.fr}, <CityName /> <span className="tabular-nums">{SITE.address.postalCode}</span>
                    </p>
                    <p lang="ar" dir="rtl" className="mt-1 text-end font-arabic text-sm text-white/55">
                      {SITE.address.ar}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-base font-semibold leading-relaxed text-white/90">{SITE.address.ar}</p>
                    <p lang="fr" dir="ltr" className="mt-1 text-end font-latin text-sm text-white/55">
                      {SITE.address.fr} — <CityName variant="paren" /> <span className="tabular-nums">{SITE.address.postalCode}</span>
                    </p>
                  </>
                )}
                <p dir="ltr" className="mt-2 font-latin text-xs text-white/50 rtl:text-end">
                  Plus Code: {SITE.address.plusCode} <CityName />
                </p>
              </address>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary h-11 px-5 text-sm">
                  <Navigation size={17} aria-hidden="true" />
                  {t.info.directions}
                </a>
                <button type="button" onClick={copyAddress} className="btn-ghost h-11 px-5 text-sm" aria-live="polite">
                  {copied ? (
                    <Check key="done" size={17} aria-hidden="true" className="animate-pop text-success" />
                  ) : (
                    <Copy key="copy" size={17} aria-hidden="true" />
                  )}
                  {copied ? t.info.copied : t.info.copy}
                </button>
              </div>
            </div>
          </Card>

          {/* Contact */}
          <Card className="p-6 sm:p-7 lg:col-span-7" labelledBy="contact-title">
            <CardTitle id="contact-title" icon={<Phone size={18} />}>
              {t.info.contactTitle}
            </CardTitle>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {Object.values(PHONES).map((line) => (
                <li key={line.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold text-white/55">{t.phones[line.id]}</p>
                  <p dir="ltr" className="mt-1 font-latin text-xl font-black tabular-nums tracking-wide text-white/95 rtl:text-end">
                    {line.display}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={telHref(line)}
                      className="tactile inline-flex h-11 items-center justify-center gap-1.5 rounded-pill bg-white/[0.07] text-sm font-semibold text-white/90 hover:bg-white/[0.12]"
                    >
                      <Phone size={16} aria-hidden="true" />
                      {t.info.call}
                    </a>
                    <a
                      href={waHref(line, t.quickWa)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile glint inline-flex h-11 items-center justify-center gap-1.5 rounded-pill bg-whatsapp text-sm font-bold text-whatsapp-on hover:brightness-110"
                    >
                      <WhatsAppIcon size={16} />
                      {t.info.whatsapp}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Rating & socials */}
          <Card className="flex flex-col justify-between gap-6 p-6 sm:p-7 lg:col-span-5" labelledBy="social-title" delay={90}>
            <div>
              <CardTitle id="social-title" icon={<Star size={18} />}>
                {t.info.reviewsTitle}
              </CardTitle>
              <div className="mt-5 flex items-end gap-4">
                <p dir="ltr" className="font-latin text-6xl font-black leading-none tabular-nums text-white/95">
                  {SITE.rating.value}
                </p>
                <div className="pb-1">
                  <Stars value={SITE.rating.value} label={t.info.rating(SITE.rating.value)} />
                  <a
                    href={SITE.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-sm text-white/60 underline-offset-4 hover:text-white hover:underline"
                  >
                    {t.info.reviews(SITE.rating.count)}
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-white/70">{t.info.follow}</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <a
                  href={SITE.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile inline-flex h-11 items-center gap-2 rounded-pill border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-white/85 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                >
                  <InstagramIcon size={18} />
                  <span dir="ltr" className="font-latin">
                    @marouzine
                  </span>
                </a>
                <a
                  href={SITE.socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile inline-flex h-11 items-center gap-2 rounded-pill border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-white/85 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                >
                  <FacebookIcon size={18} />
                  Facebook
                </a>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
