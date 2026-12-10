'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { getVariant, lineKey, localizeItem, variantLabel } from '@/data/menu';
import { computeTotals, formatPrice, resolveLines, type CartLine, type ResolvedLine, type ServiceMode, type Totals } from '@/lib/pricing';
import { boundInput, type CustomerField } from '@/lib/sanitize';
import type { PhoneLineId } from '@/lib/site';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';
import type { CustomerDetails } from '@/lib/whatsapp';
import { useLocale } from '../i18n/LanguageProvider';

/**
 * v2 stores `savedAt`: a cart left from an earlier visit (or from testing) expires instead of
 * silently re-appearing as quantity badges on dishes the visitor did not add this time.
 */
const CART_KEY = 'marouzine:cart:v2';
const LEGACY_CART_KEYS = ['marouzine:cart:v1'];
const CART_TTL_MS = 6 * 60 * 60 * 1000;
const CUSTOMER_KEY = 'marouzine:customer:v1';
/** How long the "+1" / ring feedback of the last add stays mounted (longest animation is 650 ms). */
const PULSE_MS = 700;

interface StoredCart {
  savedAt?: number;
  lines?: unknown;
  mode?: unknown;
}

interface State {
  lines: CartLine[];
  mode: ServiceMode;
  customer: CustomerDetails;
  phoneLine: PhoneLineId;
}

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'sync'; lines: CartLine[]; mode: ServiceMode }
  | { type: 'add'; itemId: string; variantId: string }
  | { type: 'setQty'; key: string; qty: number }
  | { type: 'clear' }
  | { type: 'mode'; mode: ServiceMode }
  | { type: 'customer'; patch: Partial<CustomerDetails> }
  | { type: 'phoneLine'; phoneLine: PhoneLineId };

const EMPTY_CUSTOMER: CustomerDetails = { name: '', phone: '', address: '', notes: '' };
const INITIAL: State = { lines: [], mode: 'delivery', customer: EMPTY_CUSTOMER, phoneLine: 'primary' };
const MAX_QTY = 50;
const CUSTOMER_FIELDS: CustomerField[] = ['name', 'phone', 'address', 'notes'];

/** Every customer value goes through the same bound/strip pass — typed, restored or patched. */
function sanitizeCustomer(input: unknown, base: CustomerDetails = EMPTY_CUSTOMER): CustomerDetails {
  const source = (input && typeof input === 'object' ? input : {}) as Partial<Record<CustomerField, unknown>>;
  const out = { ...base };
  for (const field of CUSTOMER_FIELDS) {
    if (field in source) out[field] = boundInput(source[field], field);
  }
  return out;
}

/** localStorage can be edited by hand: rebuild each line from known ids and clamp quantities. */
function sanitizeLines(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];
  const byKey = new Map<string, CartLine>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const { itemId, variantId, qty } = raw as Partial<CartLine>;
    if (typeof itemId !== 'string' || typeof variantId !== 'string' || !getVariant(itemId, variantId)) continue;
    const n = Math.min(MAX_QTY, Math.floor(Number(qty)));
    if (!Number.isFinite(n) || n < 1) continue;
    const key = lineKey(itemId, variantId);
    byKey.set(key, { key, itemId, variantId, qty: n });
  }
  return Array.from(byKey.values());
}

const sameLines = (a: CartLine[], b: CartLine[]) =>
  a.length === b.length && a.every((line, i) => line.key === b[i]?.key && line.qty === b[i]?.qty);

function readStoredCart(raw: StoredCart, now = Date.now()): { lines: CartLine[]; mode: ServiceMode } {
  const mode: ServiceMode = raw.mode === 'takeaway' ? 'takeaway' : 'delivery';
  const fresh = typeof raw.savedAt === 'number' && now - raw.savedAt >= 0 && now - raw.savedAt < CART_TTL_MS;
  return { lines: fresh ? sanitizeLines(raw.lines) : [], mode };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.state };
    case 'sync':
      // Same content (e.g. our own write echoed by another tab) → same state object → no re-render, no re-write.
      if (state.mode === action.mode && sameLines(state.lines, action.lines)) return state;
      return { ...state, lines: action.lines, mode: action.mode };
    case 'add': {
      const key = lineKey(action.itemId, action.variantId);
      const existing = state.lines.find((l) => l.key === key);
      const lines = existing
        ? state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l))
        : [...state.lines, { key, itemId: action.itemId, variantId: action.variantId, qty: 1 }];
      return { ...state, lines };
    }
    case 'setQty': {
      const qty = Math.min(MAX_QTY, Math.max(0, Math.round(action.qty)));
      const lines = qty === 0 ? state.lines.filter((l) => l.key !== action.key) : state.lines.map((l) => (l.key === action.key ? { ...l, qty } : l));
      return { ...state, lines };
    }
    case 'clear':
      return { ...state, lines: [] };
    case 'mode':
      return { ...state, mode: action.mode };
    case 'customer':
      return { ...state, customer: sanitizeCustomer(action.patch, state.customer) };
    case 'phoneLine':
      return { ...state, phoneLine: action.phoneLine };
  }
}

/** The last order handed to WhatsApp. Its number lives only inside the message (`url`). */
export interface LastOrder {
  url: string;
  total: number;
  phoneDisplay: string;
}

interface CartContextValue {
  hydrated: boolean;
  lines: ResolvedLine[];
  totals: Totals;
  mode: ServiceMode;
  customer: CustomerDetails;
  phoneLine: PhoneLineId;
  /**
   * Quantity per exact cart line (`itemId:variantId`). The only source for the menu's "+" badges:
   * a dish card reads its own selected portion's key, so removing or decrementing a line anywhere
   * (drawer, other tab) updates or clears exactly that badge on the next render.
   */
  qtyByKey: Readonly<Record<string, number>>;
  /** The line that was just added (cleared after PULSE_MS) — drives the "+1" / ring micro-feedback. */
  addPulse: { key: string; tick: number } | null;
  add: (itemId: string, variantId: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  setMode: (mode: ServiceMode) => void;
  updateCustomer: (patch: Partial<CustomerDetails>) => void;
  setPhoneLine: (line: PhoneLineId) => void;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  announce: (message: string) => void;
  /** The order most recently handed to WhatsApp (kept in memory so it can be re-opened). */
  lastOrder: LastOrder | null;
  setLastOrder: (order: LastOrder | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [addPulse, setAddPulse] = useState<CartContextValue['addPulse']>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);
  const tickRef = useRef(0);
  const pulseTimer = useRef(0);
  const { t, locale } = useLocale();
  const i18nRef = useRef({ t, locale });
  i18nRef.current = { t, locale };

  // Restore cart + customer details saved on this device; drop carts from older storage versions.
  useEffect(() => {
    LEGACY_CART_KEYS.forEach(removeKey);
    const cart = readStoredCart(readJSON<StoredCart>(CART_KEY, {}));
    const saved = readJSON<Partial<Pick<State, 'customer' | 'phoneLine'>>>(CUSTOMER_KEY, {});
    dispatch({
      type: 'hydrate',
      state: {
        lines: cart.lines,
        mode: cart.mode,
        customer: sanitizeCustomer(saved.customer),
        phoneLine: saved.phoneLine === 'secondary' ? 'secondary' : 'primary',
      },
    });
    setHydrated(true);

    // Another tab changed the order: mirror it so badges, bar and drawer never disagree.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_KEY) return;
      let raw: StoredCart = {};
      try {
        raw = e.newValue ? (JSON.parse(e.newValue) as StoredCart) : {};
      } catch {
        return;
      }
      dispatch({ type: 'sync', ...readStoredCart(raw) });
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearTimeout(pulseTimer.current);
    };
  }, []);

  useEffect(() => {
    if (hydrated) writeJSON(CART_KEY, { savedAt: Date.now(), lines: state.lines, mode: state.mode });
  }, [hydrated, state.lines, state.mode]);

  useEffect(() => {
    if (hydrated) writeJSON(CUSTOMER_KEY, { customer: state.customer, phoneLine: state.phoneLine });
  }, [hydrated, state.customer, state.phoneLine]);

  const lines = useMemo(() => resolveLines(state.lines), [state.lines]);
  const totals = useMemo(() => computeTotals(lines, state.mode), [lines, state.mode]);

  const qtyByKey = useMemo(() => {
    const byKey: Record<string, number> = {};
    for (const l of lines) byKey[lineKey(l.itemId, l.variantId)] = l.qty;
    return byKey;
  }, [lines]);

  const firePulse = useCallback((key: string | null) => {
    window.clearTimeout(pulseTimer.current);
    if (!key) {
      setAddPulse(null);
      return;
    }
    tickRef.current += 1;
    setAddPulse({ key, tick: tickRef.current });
    pulseTimer.current = window.setTimeout(() => setAddPulse(null), PULSE_MS);
  }, []);

  const announce = useCallback((message: string) => {
    // Clear first so repeating the same sentence is announced again.
    setLiveMessage('');
    requestAnimationFrame(() => setLiveMessage(message));
  }, []);

  const add = useCallback(
    (itemId: string, variantId: string) => {
      const found = getVariant(itemId, variantId);
      if (!found) return;
      dispatch({ type: 'add', itemId, variantId });
      firePulse(lineKey(itemId, variantId));
      const { t: dict, locale: lang } = i18nRef.current;
      announce(dict.dish.added(localizeItem(found.item, lang).name, variantLabel(found.variant, lang), formatPrice(found.variant.price)));
    },
    [announce, firePulse],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      hydrated,
      lines,
      totals,
      mode: state.mode,
      customer: state.customer,
      phoneLine: state.phoneLine,
      qtyByKey,
      addPulse,
      add,
      setQty: (key, qty) => {
        dispatch({ type: 'setQty', key, qty });
        if (qty <= 0) firePulse(null);
      },
      clear: () => {
        dispatch({ type: 'clear' });
        firePulse(null);
      },
      setMode: (mode) => dispatch({ type: 'mode', mode }),
      updateCustomer: (patch) => dispatch({ type: 'customer', patch }),
      setPhoneLine: (phoneLine) => dispatch({ type: 'phoneLine', phoneLine }),
      isOpen,
      openDrawer: () => setIsOpen(true),
      closeDrawer: () => setIsOpen(false),
      announce,
      lastOrder,
      setLastOrder,
    }),
    [hydrated, lines, totals, state.mode, state.customer, state.phoneLine, qtyByKey, addPulse, add, firePulse, isOpen, announce, lastOrder],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </p>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
