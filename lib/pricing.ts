import { getVariant, type MenuItem, type MenuVariant } from '@/data/menu';
import { SITE } from './site';

export type ServiceMode = 'delivery' | 'takeaway';

export interface CartLine {
  key: string;
  itemId: string;
  variantId: string;
  qty: number;
}

export interface ResolvedLine extends CartLine {
  item: MenuItem;
  variant: MenuVariant;
  lineTotal: number;
}

export interface Totals {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  /** "free" when an item in the order includes delivery, "fee" otherwise, "none" for take-away. */
  delivery: 'free' | 'fee' | 'none';
  total: number;
}

/** Drops lines whose dish/portion no longer exists (menu updated since the cart was saved). */
export function resolveLines(lines: CartLine[]): ResolvedLine[] {
  const out: ResolvedLine[] = [];
  for (const line of lines) {
    const found = getVariant(line.itemId, line.variantId);
    if (!found || line.qty < 1) continue;
    out.push({ ...line, ...found, lineTotal: found.variant.price * line.qty });
  }
  return out;
}

/**
 * Delivery is charged once per order: free if any dish in the order includes delivery
 * (the 65 DH+ meals and family platters), otherwise the flat fee.
 */
export function computeTotals(lines: ResolvedLine[], mode: ServiceMode): Totals {
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);

  let delivery: Totals['delivery'] = 'none';
  let deliveryFee = 0;
  if (mode === 'delivery' && itemCount > 0) {
    const free = lines.some((l) => l.variant.delivery === 'free');
    delivery = free ? 'free' : 'fee';
    deliveryFee = free ? 0 : SITE.delivery.fee;
  }

  return { itemCount, subtotal, deliveryFee, delivery, total: subtotal + deliveryFee };
}

/** Prices are always "X DH" with Latin digits, in both languages (as on the restaurant's menu boards). */
export const formatPrice = (value: number) => `${value.toLocaleString('en-US')} DH`;
