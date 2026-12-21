import 'server-only';

import { headers } from 'next/headers';

import { clientIpFrom, minutesText, take } from './throttle';

/** Per-form submissions allowed per IP per 15 minutes (default: the throttle's). */
const FORM_LIMITS = { igrs: 40 };

/**
 * Shared spam guard for the public forms that send email.
 *
 * - `website` is a hidden "honeypot" input: people never see it, bots fill it.
 * - Each visitor gets a handful of submissions per 15 minutes per form, reusing
 *   the login throttle (every submission counts as one "attempt").
 *
 * Returns `{ ok: true }`, `{ ok: false, error }`, or `{ ok: false, silent: true }`
 * for a bot — which should be shown the normal success screen and nothing sent.
 */
export async function guardForm(formName, data) {
  if (String(data?.website || '').trim()) return { ok: false, silent: true };

  const ip = clientIpFrom(await headers());
  const key = `form:${formName}:${ip}`;

  // Grievances are filed from the campus lab/Wi-Fi, where many students share
  // one public IP, so that form gets a roomier allowance.
  const gate = await take(key, { max: FORM_LIMITS[formName] });
  if (!gate.allowed) {
    return {
      ok: false,
      error: `Too many submissions from your connection. Please try again in ${minutesText(gate.retryAfterMinutes)}.`,
    };
  }
  return { ok: true };
}

/**
 * Whether an automatic acknowledgement may go to `email` now. The address is
 * typed by the visitor, so without this the forms could be used to flood a
 * stranger's inbox from the college's domain: at most 3 a day per address.
 */
export async function receiptAllowed(email) {
  const address = String(email || '').trim().toLowerCase();
  if (!address) return false;
  const gate = await take(`receipt:${address}`, { max: 3, windowMs: 24 * 60 * 60 * 1000 });
  return gate.allowed;
}

/**
 * Limit for looking up grievances by reference number (status page and
 * letter downloads): 30 per 15 minutes per IP, enough for real use and far
 * too few to guess reference numbers.
 */
export async function lookupAllowed() {
  const ip = clientIpFrom(await headers());
  return take(`igrs-lookup:${ip}`, { max: 30 });
}

/** Trim and cap a visitor-typed value. */
export function clean(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}
