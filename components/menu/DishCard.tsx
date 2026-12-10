'use client';

import { AnimatePresence, m } from 'framer-motion';
import { Phone, Plus, UtensilsCrossed } from 'lucide-react';
import Image from 'next/image';
import { useId, useState } from 'react';
import { getImage, lineKey, localizeItem, perkLabel, variantLabel, type MenuItem } from '@/data/menu';
import { cn } from '@/lib/cn';
import { otherLocale } from '@/lib/i18n';
import { PHONES, SITE, telHref } from '@/lib/site';
import { useCart } from '../cart/CartProvider';
import { useLocale } from '../i18n/LanguageProvider';
import { Reveal } from '../motion/Reveal';
import { ShimmerBadge } from '../motion/ShimmerBadge';

interface DishCardProps {
  item: MenuItem;
  index: number;
  /** Animate in even if already on screen (cards re-mounted by a filter change). */
  appear?: boolean;
}

export function DishCard({ item, index, appear = false }: DishCardProps) {
  const { add, qtyByKey, addPulse } = useCart();
  const { t, locale } = useLocale();
  const [variantId, setVariantId] = useState(item.variants[0].id);
  const groupName = useId();
  const titleId = useId();

  const variant = item.variants.find((v) => v.id === variantId) ?? item.variants[0];
  const text = localizeItem(item, locale);
  const portion = variantLabel(variant, locale);
  const image = getImage(variant.image ?? item.image);
  // Exact cart line for THIS dish + THIS selected portion. No per-dish totals, no shared state:
  // the badge exists only while that line is in the order, and shows that line's quantity.
  const key = lineKey(item.id, variant.id);
  const qty = qtyByKey[key] ?? 0;
  const pulse = addPulse && addPulse.key === key ? addPulse.tick : null;

  return (
    <Reveal
      as="article"
      aria-labelledby={titleId}
      data-dish={item.id}
      delay={appear ? Math.min(index, 5) * 45 : (index % 3) * 60}
      appear={appear}
      className="group relative flex flex-col overflow-hidden rounded-card border border-white/[0.07] bg-surface shadow-card transition-[border-color,box-shadow] duration-300 hover:border-primary/30 hover:shadow-[0_24px_48px_-24px_rgb(var(--primary)/0.35)]"
    >
      {/* Photo */}
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-sunken">
        {image ? (
          <AnimatePresence initial={false}>
            <m.div
              key={image.src}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="absolute inset-0"
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
                placeholder="blur"
                blurDataURL={image.blurDataURL}
                className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.045]"
              />
            </m.div>
          </AnimatePresence>
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,rgb(var(--primary)/0.18),transparent_65%)]">
            <UtensilsCrossed size={40} className="text-white/25" aria-hidden="true" />
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-surface via-surface/40 to-transparent" />

        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start gap-1.5">
          {text.badge ? <ShimmerBadge className="bg-void/80">{text.badge}</ShimmerBadge> : null}
          {variant.perks.map((perk) => (
            <ShimmerBadge
              key={perk}
              shimmer={false}
              tone={perk === 'bissam' ? 'hibiscus' : perk === 'free-delivery' ? 'success' : 'neutral'}
              className="bg-void/80"
            >
              {perkLabel(perk, locale)}
            </ShimmerBadge>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-5 pt-3">
        <div>
          <h3 id={titleId} className="text-xl font-extrabold leading-snug text-white/95">
            {text.name}
          </h3>
          {/* The other language's name, aligned to this page's start edge (end of its own direction). */}
          <p
            lang={otherLocale(locale)}
            dir={locale === 'ar' ? 'ltr' : 'rtl'}
            className={cn(
              'mt-0.5 text-end text-xs font-medium text-white/55',
              locale === 'ar' ? 'font-latin uppercase tracking-[0.14em]' : 'font-arabic',
            )}
          >
            {text.altName}
          </p>
        </div>
        <p className="text-sm leading-relaxed text-white/65">{text.description}</p>

        {item.variants.length > 1 ? (
          <fieldset className="mt-1">
            <legend className="mb-2 text-xs font-semibold text-white/55">{t.dish.choosePortion}</legend>
            <div className="flex flex-wrap gap-2">
              {item.variants.map((v) => (
                <label key={v.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name={groupName}
                    value={v.id}
                    checked={v.id === variant.id}
                    onChange={() => setVariantId(v.id)}
                    className="peer sr-only"
                  />
                  <span className="tactile inline-flex min-h-10 items-center gap-2 rounded-pill border border-white/10 bg-white/[0.04] px-3.5 text-sm font-medium text-white/75 peer-checked:border-primary/70 peer-checked:bg-primary/15 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary-soft hover:border-white/25 hover:text-white">
                    {variantLabel(v, locale)}
                    <span className="font-latin text-xs font-semibold tabular-nums opacity-70" dir="ltr">
                      {v.price} DH
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {item.phoneOrder ? (
          <a
            href={telHref(PHONES.primary)}
            className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-primary-soft underline-offset-4 hover:underline"
          >
            <Phone size={14} aria-hidden="true" />
            {t.dish.phoneConfirm} <span dir="ltr" className="font-latin tabular-nums">{PHONES.primary.display}</span>
          </a>
        ) : null}

        {/* Price + add */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="flex items-baseline gap-1.5" dir="ltr">
              <span className="font-latin text-3xl font-black tabular-nums text-white/95">{variant.price}</span>
              <span className="font-latin text-sm font-bold text-primary">DH</span>
            </p>
            <p className={cn('mt-0.5 text-xs', variant.delivery === 'free' ? 'text-success' : 'text-white/55')}>
              {variant.delivery === 'free' ? (
                t.dish.freeDelivery
              ) : (
                <>
                  <span dir="ltr" className="font-latin tabular-nums">
                    +{SITE.delivery.fee} DH
                  </span>{' '}
                  {t.dish.deliveryFee}
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            data-add
            onClick={() => add(item.id, variant.id)}
            aria-label={t.dish.add(text.name, portion, variant.price, qty)}
            className="tactile-icon group/add relative grid h-14 w-14 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-primary-on shadow-glow hover:bg-primary-soft hover:shadow-[0_0_0_1px_rgb(var(--primary)/0.35),0_16px_44px_-10px_rgb(var(--primary)/0.75)]"
          >
            {pulse ? (
              <span
                key={`ring-${pulse}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 animate-ring-burst rounded-full border-2 border-primary-soft"
              />
            ) : null}
            <Plus
              size={26}
              strokeWidth={2.75}
              aria-hidden="true"
              className="transition-transform duration-300 ease-out-expo group-hover/add:rotate-90 group-active/add:scale-90"
            />
            {qty > 0 ? (
              <span
                // Re-keyed per line + quantity: pops on every change (menu "+", drawer stepper,
                // another tab) and is never reused when the selected portion changes.
                key={`${key}:${qty}`}
                data-qty-badge={key}
                aria-hidden="true"
                className="absolute -end-1 -top-1 grid h-6 min-w-6 animate-pop place-items-center rounded-full border-2 border-surface bg-white px-1 font-latin text-xs font-black text-void tabular-nums"
              >
                {qty}
              </span>
            ) : null}
            {pulse ? (
              <span
                key={pulse}
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 animate-float-up font-latin text-sm font-black text-primary-soft"
              >
                +1
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </Reveal>
  );
}
