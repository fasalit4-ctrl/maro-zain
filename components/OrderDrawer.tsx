'use client';

import { AnimatePresence, m } from 'framer-motion';
import { Bike, Check, CheckCircle2, Clock, ExternalLink, Loader2, MapPin, Minus, Plus, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useRef, useState, type FormEvent, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { getImage, localizeItem, variantLabel } from '@/data/menu';
import { cn } from '@/lib/cn';
import { useMediaQuery, useOpenStatus } from '@/lib/hooks';
import type { Dictionary } from '@/lib/i18n';
import { allocateOrderNumber } from '@/lib/orderCounter';
import { formatPrice, type ServiceMode } from '@/lib/pricing';
import { FIELD_LIMITS } from '@/lib/sanitize';
import { PHONES, SITE, type PhoneLineId } from '@/lib/site';
import { buildOrderMessage, buildOrderUrl, type CustomerDetails } from '@/lib/whatsapp';
import { useCart } from './cart/CartProvider';
import { CityName } from './CityName';
import { useLocale } from './i18n/LanguageProvider';
import { WhatsAppIcon } from './icons/BrandIcons';
import { useSmoothScroll } from './motion/LenisProvider';

type Field = 'name' | 'phone' | 'address';
type FieldErrors = Partial<Record<Field, string>>;

const FIELD_ORDER: Field[] = ['name', 'phone', 'address'];
const PHONE_RE = /^(?:\+?212|00212|0)?[5-7]\d{8}$/;

function validate(customer: CustomerDetails, mode: ServiceMode, messages: Dictionary['drawer']['errors']): FieldErrors {
  const errors: FieldErrors = {};
  if (customer.name.trim().length < 2) errors.name = messages.name;
  if (!PHONE_RE.test(customer.phone.replace(/[\s.\-()]/g, ''))) errors.phone = messages.phone;
  if (mode === 'delivery' && customer.address.trim().length < 4) errors.address = messages.address;
  return errors;
}

/* ───────────────────────── Drawer shell ───────────────────────── */

export function OrderDrawer() {
  const { isOpen, closeDrawer } = useCart();
  const { dir } = useLocale();
  const { stop, start } = useSmoothScroll();
  // Read synchronously: the drawer is client-only, and its slide direction must be right on the first frame.
  const isDesktop = useMediaQuery('(min-width: 768px)', true);

  // Lock page scroll (Lenis + native) while the drawer is open.
  useEffect(() => {
    if (!isOpen) return;
    stop();
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previous;
      start();
    };
  }, [isOpen, stop, start]);

  return (
    <AnimatePresence>
      {isOpen ? <DrawerPanel key="order-drawer" isDesktop={isDesktop} fromLeft={dir === 'rtl'} onClose={closeDrawer} /> : null}
    </AnimatePresence>
  );
}

/** Desktop: the panel slides in from the reading "end" side (left in Arabic, right in French). Phones: bottom sheet. */
function DrawerPanel({ isDesktop, fromLeft, onClose }: { isDesktop: boolean; fromLeft: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cart = useCart();
  const { t, locale } = useLocale();
  const [justSent, setJustSent] = useState(false);

  // Focus the dialog on open, restore focus to the trigger on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(id);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    const focusables = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const hasLines = cart.lines.length > 0;
  const showSuccess = justSent && cart.lastOrder;

  const offscreen = fromLeft ? '-108%' : '108%';
  const panelMotion = isDesktop
    ? { initial: { x: offscreen, y: 0 }, animate: { x: 0, y: 0 }, exit: { x: offscreen, y: 0 } }
    : { initial: { y: '100%', x: 0 }, animate: { y: 0, x: 0 }, exit: { y: '100%', x: 0 } };

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <m.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80"
      />
      <m.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-title"
        onKeyDown={onKeyDown}
        {...panelMotion}
        transition={{ type: 'spring', stiffness: 340, damping: 36 }}
        className={cn(
          'absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-surface shadow-float md:inset-y-3 md:max-h-none md:w-[460px] md:rounded-[28px]',
          fromLeft ? 'md:left-3 md:right-auto' : 'md:left-auto md:right-3',
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-white/15 md:hidden" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/15 text-primary-soft">
              <ShoppingBag size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 id="order-title" className="text-lg font-extrabold text-white/95">
                {t.drawer.title}
              </h2>
              <p className="text-xs text-white/55">
                {locale === 'fr' ? SITE.name : SITE.nameAr} · <CityName />
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.drawer.close}
            className="tactile-icon group/close grid h-11 w-11 place-items-center rounded-full bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white"
          >
            <X size={20} aria-hidden="true" className="transition-transform duration-300 ease-out-expo group-hover/close:rotate-90" />
          </button>
        </div>

        {showSuccess ? (
          <SuccessView onClose={onClose} onNewOrder={() => setJustSent(false)} />
        ) : hasLines ? (
          <OrderForm onSent={() => setJustSent(true)} />
        ) : (
          <EmptyView onClose={onClose} />
        )}
      </m.div>
    </div>
  );
}

/* ───────────────────────── Order form ───────────────────────── */

function OrderForm({ onSent }: { onSent: () => void }) {
  const cart = useCart();
  const { lines, totals, mode, customer, phoneLine } = cart;
  const { t, locale } = useLocale();
  const status = useOpenStatus();
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const errors = validate(customer, mode, t.drawer.errors);
  const showError = (f: Field) => (submitted || touched[f] ? errors[f] : undefined);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return; // no double taps → no skipped order numbers
    setSubmitted(true);
    const firstInvalid = FIELD_ORDER.find((f) => errors[f]);
    if (firstInvalid) {
      document.getElementById(`order-${firstInvalid}`)?.focus();
      cart.announce(t.drawer.fixErrors);
      return;
    }

    setSending(true);
    // Open the tab inside the tap (so popup blockers allow it), then point it at WhatsApp
    // once the order number has been assigned behind the scenes.
    const win = window.open('', '_blank');
    if (win) win.opener = null;

    const line = PHONES[phoneLine];
    const { value: orderNumber } = await allocateOrderNumber();
    const message = buildOrderMessage({ orderNumber, mode, customer, lines, totals, locale });
    const url = buildOrderUrl(line, message);

    if (win && !win.closed) win.location.href = url;
    else window.location.href = url;

    cart.setLastOrder({ url, total: totals.total, phoneDisplay: line.display });
    cart.clear();
    setSending(false);
    onSent();
  };

  return (
    <>
      <form
        id="order-form"
        noValidate
        onSubmit={handleSubmit}
        data-lenis-prevent
        className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-5"
      >
        {/* Items */}
        <section aria-labelledby="order-items-title">
          <h3 id="order-items-title" className="drawer-label">
            {t.drawer.items} <span className="font-normal text-white/45">({t.itemCount(totals.itemCount)})</span>
          </h3>
          <ul className="mt-3 space-y-2.5">
            {lines.map((line) => {
              const img = getImage(line.variant.image ?? line.item.image);
              const dishName = localizeItem(line.item, locale).name;
              return (
                <li key={line.key} className="flex animate-fade-up gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-2.5">
                  <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-surface-sunken">
                    {img ? <Image src={img.src} alt="" fill sizes="72px" className="object-cover" /> : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white/90">{dishName}</p>
                        <p className="text-xs text-white/55">
                          {variantLabel(line.variant, locale)} ·{' '}
                          <span dir="ltr" className="font-latin tabular-nums">
                            {line.variant.price} DH
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => cart.setQty(line.key, 0)}
                        aria-label={t.drawer.remove(dishName)}
                        className="tactile-icon -me-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/45 hover:bg-hibiscus/15 hover:text-hibiscus-soft"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-pill border border-white/10 bg-void/40 p-0.5" role="group" aria-label={t.drawer.quantity(dishName)}>
                        <button
                          type="button"
                          onClick={() => cart.setQty(line.key, line.qty + 1)}
                          aria-label={t.drawer.increase}
                          className="tactile-icon grid h-9 w-9 place-items-center rounded-full text-white/85 hover:bg-primary/20 hover:text-white active:bg-primary/30"
                        >
                          <Plus size={16} aria-hidden="true" />
                        </button>
                        <span className="grid min-w-6 overflow-hidden text-center font-latin text-sm font-bold tabular-nums text-white">
                          <span key={line.qty} className="animate-tick">
                            {line.qty}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => cart.setQty(line.key, line.qty - 1)}
                          aria-label={line.qty === 1 ? t.drawer.removeOne : t.drawer.decrease}
                          className="tactile-icon grid h-9 w-9 place-items-center rounded-full text-white/85 hover:bg-white/10 hover:text-white active:bg-white/15"
                        >
                          <Minus size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <span key={line.lineTotal} dir="ltr" className="inline-block animate-tick font-latin text-sm font-extrabold tabular-nums text-white/90">
                        {formatPrice(line.lineTotal)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Service mode */}
        <fieldset>
          <legend className="drawer-label">{t.drawer.serviceMode}</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <ChoiceCard
              name="service-mode"
              checked={mode === 'delivery'}
              onChange={() => cart.setMode('delivery')}
              icon={<Bike size={20} />}
              title={t.drawer.delivery}
              subtitle={t.drawer.deliveryHint}
            />
            <ChoiceCard
              name="service-mode"
              checked={mode === 'takeaway'}
              onChange={() => cart.setMode('takeaway')}
              icon={<Store size={20} />}
              title={t.drawer.takeaway}
              subtitle={t.drawer.takeawayHint}
            />
          </div>
        </fieldset>

        {/* Customer */}
        <fieldset className="space-y-4">
          <legend className="drawer-label">{t.drawer.customer}</legend>
          <TextField
            id="order-name"
            label={t.drawer.name}
            optionalLabel={t.drawer.optional}
            required
            autoComplete="name"
            maxLength={FIELD_LIMITS.name}
            value={customer.name}
            error={showError('name')}
            onChange={(v) => cart.updateCustomer({ name: v })}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder={t.drawer.namePlaceholder}
          />
          <TextField
            id="order-phone"
            label={t.drawer.phone}
            optionalLabel={t.drawer.optional}
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={FIELD_LIMITS.phone}
            dir="ltr"
            value={customer.phone}
            error={showError('phone')}
            onChange={(v) => cart.updateCustomer({ phone: v })}
            onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
            placeholder="06 12 34 56 78"
          />
          {mode === 'delivery' ? (
            <TextField
              id="order-address"
              label={t.drawer.address}
              optionalLabel={t.drawer.optional}
              required
              autoComplete="street-address"
              maxLength={FIELD_LIMITS.address}
              value={customer.address}
              error={showError('address')}
              onChange={(v) => cart.updateCustomer({ address: v })}
              onBlur={() => setTouched((t) => ({ ...t, address: true }))}
              placeholder={t.drawer.addressPlaceholder}
              hint={t.drawer.addressHint}
            />
          ) : (
            <a
              href={SITE.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-lift flex animate-fade-up items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-sm hover:border-white/20"
            >
              <MapPin size={18} className="mt-0.5 shrink-0 text-primary-soft" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-white/90">{t.drawer.pickupTitle}</span>
                <span className="mt-0.5 block text-white/60">
                  {locale === 'fr' ? (
                    <>
                      {SITE.address.fr}, <CityName /> <span className="tabular-nums">{SITE.address.postalCode}</span>
                    </>
                  ) : (
                    SITE.address.ar
                  )}
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary-soft">
                  {t.drawer.openMaps} <ExternalLink size={12} aria-hidden="true" />
                </span>
              </span>
            </a>
          )}
          <TextField
            id="order-notes"
            label={t.drawer.notes}
            optionalLabel={t.drawer.optional}
            multiline
            maxLength={FIELD_LIMITS.notes}
            value={customer.notes}
            onChange={(v) => cart.updateCustomer({ notes: v })}
            placeholder={t.drawer.notesPlaceholder}
          />
        </fieldset>

        {/* WhatsApp line */}
        <fieldset>
          <legend className="drawer-label">{t.drawer.sendTo}</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(Object.keys(PHONES) as PhoneLineId[]).map((id) => (
              <ChoiceCard
                key={id}
                name="wa-line"
                checked={phoneLine === id}
                onChange={() => cart.setPhoneLine(id)}
                icon={<WhatsAppIcon size={18} />}
                title={t.phones[id]}
                subtitle={
                  <span dir="ltr" className="font-latin tabular-nums">
                    {PHONES[id].display}
                  </span>
                }
              />
            ))}
          </div>
        </fieldset>

        {status && !status.isOpen ? (
          <p className="flex gap-3 rounded-2xl border border-primary/25 bg-primary/10 p-3.5 text-sm leading-relaxed text-white/80">
            <Clock size={18} className="mt-0.5 shrink-0 text-primary-soft" aria-hidden="true" />
            <span>{t.drawer.closedNotice(status.detail)}</span>
          </p>
        ) : null}

      </form>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/[0.07] bg-surface-raised/70 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between text-white/65">
            <dt>{t.drawer.subtotal}</dt>
            <dd dir="ltr" className="font-latin tabular-nums">
              {formatPrice(totals.subtotal)}
            </dd>
          </div>
          <div className="flex justify-between text-white/65">
            <dt>{t.drawer.deliveryRow}</dt>
            <dd className={cn(totals.delivery === 'free' && 'font-semibold text-success')}>
              {totals.delivery === 'none' ? (
                t.drawer.pickup
              ) : totals.delivery === 'free' ? (
                t.drawer.free
              ) : (
                <span dir="ltr" className="font-latin tabular-nums">
                  {formatPrice(totals.deliveryFee)}
                </span>
              )}
            </dd>
          </div>
          {totals.delivery === 'fee' ? (
            <p className="text-xs text-white/50">{t.drawer.freeHint}</p>
          ) : null}
          <div className="flex items-baseline justify-between border-t border-white/[0.07] pt-2.5">
            <dt className="font-bold text-white/90">{t.drawer.total}</dt>
            <dd dir="ltr" className="overflow-hidden font-latin text-2xl font-black tabular-nums text-white">
              <span key={totals.total} className="inline-block animate-tick">
                {formatPrice(totals.total)}
              </span>
            </dd>
          </div>
        </dl>
        <button
          type="submit"
          form="order-form"
          disabled={sending}
          aria-busy={sending || undefined}
          className="btn-whatsapp group mt-4 w-full disabled:brightness-90"
        >
          {sending ? (
            <>
              <Loader2 size={20} aria-hidden="true" className="animate-spin" />
              {t.drawer.sending}
            </>
          ) : (
            <>
              <WhatsAppIcon size={20} className="transition-transform duration-300 ease-out-expo group-hover:-rotate-12 group-hover:scale-110" />
              {t.drawer.send}
            </>
          )}
        </button>
        <p className="mt-2 text-center text-[11px] leading-relaxed text-white/50">{t.drawer.sendHint}</p>
      </div>
    </>
  );
}

/* ───────────────────────── States ───────────────────────── */

function SuccessView({ onClose, onNewOrder }: { onClose: () => void; onNewOrder: () => void }) {
  const { lastOrder } = useCart();
  const { t } = useLocale();
  if (!lastOrder) return null;
  return (
    <div data-lenis-prevent className="flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto px-6 py-10 text-center">
      <m.span
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        className="grid h-20 w-20 place-items-center rounded-full bg-success/15 text-success"
      >
        <CheckCircle2 size={44} aria-hidden="true" />
      </m.span>
      <div role="status">
        <p className="text-2xl font-extrabold text-white/95">{t.drawer.successTitle}</p>
        <p className="mt-1 text-sm font-semibold text-white/55">
          {t.drawer.successTotal} ·{' '}
          <span dir="ltr" className="font-latin tabular-nums">
            {formatPrice(lastOrder.total)}
          </span>
        </p>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/70">
          {t.drawer.successBefore}{' '}
          <span dir="ltr" className="font-latin tabular-nums">
            {lastOrder.phoneDisplay}
          </span>
          {t.drawer.successAfter}
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2.5">
        <a href={lastOrder.url} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full">
          <WhatsAppIcon size={18} />
          {t.drawer.reopen}
        </a>
        <button
          type="button"
          onClick={() => {
            onNewOrder();
            onClose();
          }}
          className="btn-ghost w-full"
        >
          {t.drawer.backToMenu}
        </button>
      </div>
    </div>
  );
}

function EmptyView({ onClose }: { onClose: () => void }) {
  const { lastOrder } = useCart();
  const { t } = useLocale();
  const { scrollTo } = useSmoothScroll();
  return (
    <div data-lenis-prevent className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-6 py-14 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-white/[0.06] text-white/40">
        <ShoppingBag size={30} aria-hidden="true" />
      </span>
      <div>
        <p className="text-lg font-bold text-white/90">{t.drawer.emptyTitle}</p>
        <p className="mt-1 text-sm text-white/60">{t.drawer.emptyBody}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          onClose();
          window.setTimeout(() => scrollTo('#menu'), 250);
        }}
        className="btn-primary"
      >
        {t.drawer.browse}
      </button>
      {lastOrder ? (
        <a
          href={lastOrder.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 underline-offset-4 hover:text-white hover:underline"
        >
          <WhatsAppIcon size={14} />
          {t.drawer.reopenLast}
        </a>
      ) : null}
    </div>
  );
}

/* ───────────────────────── Fields ───────────────────────── */

function ChoiceCard({
  name,
  checked,
  onChange,
  icon,
  title,
  subtitle,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: ReactNode;
  title: string;
  subtitle: ReactNode;
}) {
  return (
    <label className="relative block cursor-pointer">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="tactile relative flex min-h-[64px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 pe-8 peer-checked:border-primary/70 peer-checked:bg-primary/10 peer-checked:shadow-[0_0_0_3px_rgb(var(--primary)/0.12)] peer-focus-visible:ring-2 peer-focus-visible:ring-primary-soft hover:border-white/25">
        <span
          aria-hidden="true"
          className={cn(
            'absolute end-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-on transition-[transform,opacity] duration-300 ease-out-expo',
            checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
          )}
        >
          <Check size={12} strokeWidth={3.5} />
        </span>
        <span className={cn('shrink-0 transition-colors duration-200', checked ? 'text-primary-soft' : 'text-white/50')} aria-hidden="true">
          {icon}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-sm font-bold text-white/90">{title}</span>
          <span className="mt-0.5 block truncate text-xs text-white/55">{subtitle}</span>
        </span>
      </span>
    </label>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  /** "(اختياري)" / "(facultatif)" — shown next to the label of non-required fields. */
  optionalLabel: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
  type?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  dir?: 'ltr' | 'rtl';
  maxLength?: number;
}

function TextField({ id, label, optionalLabel, value, onChange, onBlur, error, hint, required, multiline, placeholder, type = 'text', inputMode, autoComplete, dir, maxLength }: TextFieldProps) {
  const describedBy = useId();
  const hasHelp = !!(error || hint);
  const common = {
    id,
    value,
    placeholder,
    required,
    autoComplete,
    onBlur,
    maxLength,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': hasHelp ? describedBy : undefined,
    // An LTR value (phone) lines up with the label's start edge: right in Arabic, left in French.
    className: cn('field', error && 'border-danger/70 focus:border-danger focus:ring-danger/30', dir === 'ltr' && 'rtl:text-end'),
  } as const;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-white/80">
        {label}
        {required ? (
          <span className="text-primary-soft" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="text-xs font-normal text-white/45">{optionalLabel}</span>
        )}
      </label>
      {multiline ? (
        <textarea {...common} rows={2} onChange={(e) => onChange(e.target.value)} className={cn(common.className, 'h-auto min-h-[76px] resize-none py-3')} />
      ) : (
        <input {...common} type={type} inputMode={inputMode} dir={dir} onChange={(e) => onChange(e.target.value)} />
      )}
      {hasHelp ? (
        <p id={describedBy} className={cn('mt-1.5 text-xs', error ? 'font-medium text-danger' : 'text-white/50')} role={error ? 'alert' : undefined}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}

export default OrderDrawer;
