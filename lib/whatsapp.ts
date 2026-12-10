import { localizeItem, variantLabel } from '@/data/menu';
import { DICTIONARIES, type Locale } from './i18n';
import { formatPrice, type ResolvedLine, type ServiceMode, type Totals } from './pricing';
import { cleanForMessage } from './sanitize';
import { CITY, SITE, waHref, type PhoneLine } from './site';

export interface CustomerDetails {
  name: string;
  phone: string;
  address: string;
  notes: string;
}

interface OrderMessageInput {
  orderNumber: number;
  mode: ServiceMode;
  customer: CustomerDetails;
  lines: ResolvedLine[];
  totals: Totals;
  /** Language of the message — the one the customer is browsing in. */
  locale: Locale;
  date?: Date;
}

const DIVIDER = '━━━━━━━━━━━━━━';

function formatTimestamp(date: Date) {
  return new Intl.DateTimeFormat('fr-MA', {
    timeZone: SITE.hours.timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

/**
 * "Commande #23 (طلب رقم 23)" in Arabic, "Commande #23" in French — the first line of every order message.
 */
export const orderHeadline = (orderNumber: number, locale: Locale) => DICTIONARIES[locale].wa.headline(orderNumber);

/**
 * Pre-formatted WhatsApp message in the customer's language. The first line is always the order number,
 * so the team and the livreur can tell at a glance which order was delivered or is pending.
 * French messages keep each dish's Arabic name next to the French one, so the kitchen reads it either way.
 * Every customer-typed value is cleaned (single line, bounded, no WhatsApp markers) first.
 */
export function buildOrderMessage({ orderNumber, mode, customer, lines, totals, locale, date = new Date() }: OrderMessageInput) {
  const wa = DICTIONARIES[locale].wa;
  const fr = locale === 'fr';
  const name = cleanForMessage(customer.name, 'name');
  const phone = cleanForMessage(customer.phone, 'phone');
  const address = cleanForMessage(customer.address, 'address');
  const notes = cleanForMessage(customer.notes, 'notes');
  const deliveryLine = totals.delivery === 'none' ? wa.deliveryNone : totals.delivery === 'free' ? wa.deliveryFree : formatPrice(totals.deliveryFee);

  const out: string[] = [
    `*🧾 ${orderHeadline(orderNumber, locale)}*`,
    fr ? `${SITE.name} — ${SITE.nameAr} · ${CITY.labelFr}` : `${SITE.nameAr} — ${SITE.name} · ${CITY.label}`,
    DIVIDER,
    `*${wa.service}:* ${mode === 'delivery' ? wa.delivery : wa.takeaway}`,
    `*${wa.name}:* ${name}`,
    `*${wa.phone}:* ${phone}`,
  ];
  if (mode === 'delivery') out.push(`*${wa.address}:* ${address}`);
  if (notes) out.push(`*${wa.notes}:* ${notes}`);

  out.push(DIVIDER, `*${wa.items}:*`);
  lines.forEach((line, i) => {
    const dish = localizeItem(line.item, locale).name;
    const label = fr ? `${dish} (${line.item.name})` : dish;
    out.push(`${i + 1}) ${label} — ${variantLabel(line.variant, locale)}`, `     ${line.qty} × ${line.variant.price} = ${formatPrice(line.lineTotal)}`);
  });

  out.push(
    DIVIDER,
    `${wa.subtotal}: ${formatPrice(totals.subtotal)}`,
    `${wa.deliveryRow}: ${deliveryLine}`,
    `*${wa.total}: ${formatPrice(totals.total)}*`,
    DIVIDER,
    `🕒 ${formatTimestamp(date)}`,
  );

  return out.join('\n');
}

export const buildOrderUrl = (line: PhoneLine, message: string) => waHref(line, message);
