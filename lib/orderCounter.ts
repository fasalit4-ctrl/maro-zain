'use client';

import { readRaw, writeRaw } from './storage';

/**
 * Automatic order numbers ("Commande #23").
 *
 * The number is assigned behind the scenes at the moment the customer taps
 * "إرسال الطلب عبر واتساب" and only ever appears inside the WhatsApp message — there is no
 * UI that shows, sets or resets it.
 *
 * 1. Shared counter (recommended in production): POST /api/order-number increments one counter
 *    for the whole restaurant on the server (Upstash Redis), so every customer gets the next
 *    number: #1, #2 … #23. Customers cannot read or change it from the page.
 * 2. Fallback (no counter configured, offline, or the request takes too long): a per-device
 *    sequence in localStorage. Still automatic and sequential, but each phone starts at #1.
 */

const LOCAL_KEY = 'marouzine:order-seq:v1';
const REQUEST_TIMEOUT_MS = 2500;

export type OrderNumberSource = 'shared' | 'device';

export interface OrderNumber {
  value: number;
  source: OrderNumberSource;
}

const isValid = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 1;

function nextDeviceNumber(): number {
  const stored = Number(readRaw(LOCAL_KEY));
  const current = Number.isSafeInteger(stored) && stored >= 1 && stored < 1_000_000 ? stored : 1;
  writeRaw(LOCAL_KEY, String(current + 1));
  return current;
}

async function nextSharedNumber(): Promise<number | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch('/api/order-number', {
      method: 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const value = (data as { number?: unknown } | null)?.number;
    return isValid(value) ? value : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Reserve the number for an order that is being sent right now. Never rejects. */
export async function allocateOrderNumber(): Promise<OrderNumber> {
  const shared = await nextSharedNumber();
  if (shared !== null) return { value: shared, source: 'shared' };
  return { value: nextDeviceNumber(), source: 'device' };
}
