import 'server-only';

import { headers } from 'next/headers';

import { clear, clientIpFrom, minutesText, take } from './throttle';

/** Per-form submissions allowed per IP per 15 minutes (default: the throttle's). */
const FORM_LIMITS = { igrs: 40 };

const DAY_MS = 24 * 60 * 60 * 1000;
/** Submissions allowed per IP per day, per form. */
const DAILY_PER_IP = { igrs: 100, contact: 20, enquiry: 20 };
/** Form emails to the office that one IP may cause in a day, all forms together. */
const OFFICE_MAILS_PER_IP = 25;
/**
 * Emails all public forms together may send in a day (FORM_MAILS_PER_DAY).
 * The mail provider's allowance is shared with password-reset codes and
 * grievance updates, so the forms must never be able to use all of it. A
 * quarter is for receipts, the rest for messages to the office.
 */
const FORM_MAILS_PER_DAY = Math.max(4, Number(process.env.FORM_MAILS_PER_DAY) || 80);
const RECEIPTS_PER_DAY = Math.floor(FORM_MAILS_PER_DAY / 4);
const OFFICE_MAILS_PER_DAY = FORM_MAILS_PER_DAY - RECEIPTS_PER_DAY;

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
  const day = await take(`form-day:${formName}:${ip}`, { max: DAILY_PER_IP[formName] || 20, windowMs: DAY_MS });
  if (!day.allowed) {
    return { ok: false, error: 'Too many submissions from your connection today. Please try again tomorrow, or call the institute office.' };
  }
  return { ok: true };
}

/**
 * Whether a form may send one more email to the office today. Counted per IP
 * first, so one visitor cannot use up the whole site's share. A grievance is
 * saved whatever this says; only its email is skipped.
 */
export async function officeMailAllowed() {
  const ip = clientIpFrom(await headers());
  const mine = await take(`form-mail:${ip}`, { max: OFFICE_MAILS_PER_IP, windowMs: DAY_MS });
  if (!mine.allowed) return false;
  const all = await take('form-mail-office', { max: OFFICE_MAILS_PER_DAY, windowMs: DAY_MS });
  if (!all.allowed) console.warn('[mail] daily limit for form emails reached (FORM_MAILS_PER_DAY)');
  return all.allowed;
}

/**
 * Whether an automatic acknowledgement may go to `email` now. The address is
 * typed by the visitor, so without this the forms could be used to flood a
 * stranger's inbox from the college's domain: at most 3 a day per address,
 * within the site's daily share for receipts.
 */
export async function receiptAllowed(email) {
  const address = String(email || '').trim().toLowerCase();
  if (!address) return false;
  const gate = await take(`receipt:${address}`, { max: 3, windowMs: DAY_MS });
  if (!gate.allowed) return false;
  return (await take('form-mail-receipts', { max: RECEIPTS_PER_DAY, windowMs: DAY_MS })).allowed;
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

const caseKey = (ref) => `igrs-case:${ref}`;

/**
 * Limit per case, from all connections together: somebody who has a reference
 * number gets 10 tries a day at the four mobile digits (1 in 1,000). A correct
 * look-up clears the count.
 */
export async function lookupAllowedForCase(ref) {
  return (await take(caseKey(ref), { max: 10, windowMs: DAY_MS })).allowed;
}

export function clearCaseLookups(ref) {
  return clear(caseKey(ref));
}

/** Trim and cap a visitor-typed value. */
export function clean(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}
