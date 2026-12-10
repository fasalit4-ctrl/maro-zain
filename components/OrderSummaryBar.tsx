'use client';

import { AnimatePresence, m } from 'framer-motion';
import { Phone, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPrice } from '@/lib/pricing';
import { PHONES, telHref, waHref } from '@/lib/site';
import { useCart } from './cart/CartProvider';
import { useLocale } from './i18n/LanguageProvider';
import { WhatsAppIcon } from './icons/BrandIcons';

/**
 * Floating bottom bar: bag with live count + total, and quick Call / WhatsApp actions.
 * Appears once something is in the order, or while the menu is on screen.
 */
export function OrderSummaryBar() {
  const { totals, openDrawer, isOpen, hydrated } = useCart();
  const { t } = useLocale();
  const [menuInView, setMenuInView] = useState(false);

  useEffect(() => {
    const menu = document.getElementById('menu');
    if (!menu) return;
    const io = new IntersectionObserver(([entry]) => setMenuInView(!!entry?.isIntersecting), {
      rootMargin: '0px 0px -35% 0px',
    });
    io.observe(menu);
    return () => io.disconnect();
  }, []);

  const count = totals.itemCount;
  const visible = hydrated && !isOpen && (count > 0 || menuInView);
  const deliveryNote =
    totals.delivery === 'free' ? (
      t.summary.freeDelivery
    ) : totals.delivery === 'fee' ? (
      <>
        <span dir="ltr">+{totals.deliveryFee} DH</span> {t.summary.deliveryFee}
      </>
    ) : (
      t.summary.pickup
    );

  return (
    <AnimatePresence>
      {visible ? (
        <m.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {/* Opaque on phones (no backdrop blur re-computed on every scroll frame); glass on larger screens. */}
          <div className="mx-auto flex max-w-xl items-center gap-2 rounded-pill border border-white/10 bg-surface-raised/95 p-1.5 shadow-float md:bg-surface-raised/85 md:backdrop-blur-lg">
            <button
              type="button"
              onClick={openDrawer}
              className="tactile-lift glint flex h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-pill bg-primary pe-5 ps-1.5 text-primary-on hover:bg-primary-soft"
            >
              <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-on/10">
                <ShoppingBag size={20} aria-hidden="true" />
                {count > 0 ? (
                  <span
                    key={count}
                    className="absolute -end-1 -top-1 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-primary-on px-1 font-latin text-[11px] font-bold text-primary tabular-nums"
                  >
                    {count}
                  </span>
                ) : null}
              </span>
              <span className="flex min-w-0 flex-col items-start leading-tight">
                <span className="max-w-full truncate text-sm font-extrabold">{count ? t.summary.view : t.summary.empty}</span>
                <span className="max-w-full truncate text-[11px] font-semibold opacity-75">
                  {count ? (
                    <>
                      {t.itemCount(count)} · {deliveryNote}
                    </>
                  ) : (
                    t.summary.hint
                  )}
                </span>
              </span>
              <span key={totals.total} dir="ltr" className="ms-auto inline-block shrink-0 animate-tick font-latin text-lg font-black tabular-nums">
                {formatPrice(totals.total)}
              </span>
            </button>
            <a
              href={telHref(PHONES.primary)}
              aria-label={t.summary.call(PHONES.primary.display)}
              className="tactile-icon grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/[0.07] text-white/85 hover:bg-white/[0.12] hover:text-white"
            >
              <Phone size={20} aria-hidden="true" />
            </a>
            <a
              href={waHref(PHONES.primary, t.quickWa)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.summary.whatsapp}
              className="tactile-icon grid h-12 w-12 shrink-0 place-items-center rounded-full bg-whatsapp text-whatsapp-on hover:brightness-110"
            >
              <WhatsAppIcon size={20} />
            </a>
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
