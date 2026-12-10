import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * POST /api/order-number → { number: 23 }
 *
 * One shared, server-side order counter for the whole restaurant, so every WhatsApp order gets
 * the next number (Commande #1, #2 … #23) no matter which phone it comes from. The value lives
 * only on the server: the page can ask for the next number, never read, set or reset it.
 *
 * Storage: Upstash Redis over its REST API (free tier is plenty). Set either
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   or   KV_REST_API_URL + KV_REST_API_TOKEN
 * (server-only variables — never NEXT_PUBLIC_). Without them this route answers 503 and the
 * site falls back to a per-device counter.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COUNTER_KEY = process.env.ORDER_COUNTER_KEY || 'marouzine:order-seq';
/** Max orders per visitor IP per window — stops a script from inflating the counter. */
const RATE_LIMIT = 10;
const RATE_WINDOW_SECONDS = 600;

interface RedisConfig {
  url: string;
  token: string;
}

function redisConfig(): RedisConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

async function redisPipeline(cfg: RedisConfig, commands: Array<Array<string | number>>): Promise<unknown[]> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    cache: 'no-store',
    signal: AbortSignal.timeout(2000),
  });
  if (!res.ok) throw new Error(`redis http ${res.status}`);
  const data = (await res.json()) as Array<{ result?: unknown; error?: string }>;
  return data.map((entry) => {
    if (entry.error) throw new Error(entry.error);
    return entry.result;
  });
}

/** Only the site's own pages may request numbers (blocks cross-site form/fetch abuse). */
function isSameOrigin(req: NextRequest) {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function clientKey(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || req.ip || 'unknown';
  // Hashed: no raw IP addresses are stored, and the key expires with the window.
  return `marouzine:rl:${createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;
}

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return json({ error: 'forbidden' }, 403);

  const cfg = redisConfig();
  if (!cfg) return json({ error: 'not_configured' }, 503);

  try {
    const rateKey = clientKey(req);
    const [, hits] = await redisPipeline(cfg, [
      ['SET', rateKey, '0', 'EX', RATE_WINDOW_SECONDS, 'NX'],
      ['INCR', rateKey],
    ]);
    if (typeof hits === 'number' && hits > RATE_LIMIT) return json({ error: 'rate_limited' }, 429);

    const [value] = await redisPipeline(cfg, [['INCR', COUNTER_KEY]]);
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 1) throw new Error('bad counter value');
    return json({ number });
  } catch {
    // Never leak storage errors to the client; the page falls back to its device counter.
    return json({ error: 'unavailable' }, 502);
  }
}
