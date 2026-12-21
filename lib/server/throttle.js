import 'server-only';

import { sbRest, supabaseEnabled } from './supabase';

/**
 * Rate limits for the logins and public forms.
 *
 * Counts live in Supabase (`kmggp_rate_limits`, one atomic upsert per hit), so
 * every Vercel instance and every deploy shares them. An in-memory count is
 * used when Supabase is not configured (local development) and as a fallback
 * if the database cannot be reached, so an outage degrades the limit rather
 * than locking everybody out.
 *
 * Each call to `take` counts one attempt *before* the caller does its work,
 * so a burst of parallel requests cannot all slip in under the limit.
 */

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX = 8;

const memory = new Map();

function takeInMemory(key, windowMs) {
  const now = Date.now();
  for (const [k, entry] of memory) {
    if (now - entry.first > entry.windowMs) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || now - entry.first > windowMs) {
    memory.set(key, { first: now, count: 1, windowMs });
    return { hits: 1, windowStart: now };
  }
  entry.count += 1;
  return { hits: entry.count, windowStart: entry.first };
}

async function takeInDb(key, windowMs) {
  const rows = await sbRest('rpc/kmggp_rate_take', {
    method: 'POST',
    body: { p_key: key, p_window_seconds: Math.ceil(windowMs / 1000) },
  });
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (!row || typeof row.hits !== 'number') throw new Error('[supabase] rate limit returned nothing');

  // Now and then, drop windows that ended over a day ago.
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    sbRest(`kmggp_rate_limits?window_start=lt.${encodeURIComponent(cutoff)}`, { method: 'DELETE' }).catch(() => {});
  }
  return { hits: row.hits, windowStart: Date.parse(row.window_start) };
}

/**
 * Count one attempt against `key`. Returns `{ allowed: true }`, or
 * `{ allowed: false, retryAfterMinutes, retryAfterSeconds }` once more than
 * `max` attempts fall in the current window.
 */
export async function take(key, { max = DEFAULT_MAX, windowMs = DEFAULT_WINDOW_MS } = {}) {
  let result;
  if (supabaseEnabled()) {
    try {
      result = await takeInDb(key, windowMs);
    } catch (error) {
      console.error('[throttle] falling back to memory:', error?.message || error);
    }
  }
  if (!result) result = takeInMemory(key, windowMs);

  if (result.hits <= max) return { allowed: true };
  const leftMs = Math.max(1000, windowMs - (Date.now() - result.windowStart));
  return {
    allowed: false,
    retryAfterSeconds: Math.ceil(leftMs / 1000),
    retryAfterMinutes: Math.max(1, Math.ceil(leftMs / 60000)),
  };
}

/** Forget `key`'s count (after a successful sign-in, for example). */
export async function clear(key) {
  memory.delete(key);
  if (!supabaseEnabled()) return;
  await sbRest(`kmggp_rate_limits?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {});
}

/**
 * The visitor's IP for rate limiting. On Vercel `x-forwarded-for` is set by
 * the platform (a client-sent value is overwritten), and `x-real-ip` likewise.
 */
export function clientIpFrom(headerList) {
  return (
    headerList.get('x-real-ip') ||
    headerList.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

/** "about 3 minutes" — for the messages shown when a limit is hit. */
export function minutesText(minutes) {
  return `about ${minutes} minute${minutes === 1 ? '' : 's'}`;
}
