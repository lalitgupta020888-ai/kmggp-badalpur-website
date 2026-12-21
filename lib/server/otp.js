import 'server-only';

import { randomInt, timingSafeEqual } from 'node:crypto';

import { sign } from './auth';
import { resetCollection, updateCollection } from './store';

/**
 * One-time password-reset codes, shared by every login that has a
 * "Forgot password" screen (the CMS admin and the IGRS committee).
 *
 * Each login keeps its own collection, so a code mailed for one can never be
 * used on the other. Only an HMAC of the code is stored.
 *
 * - 6 digits, valid for 10 minutes, usable once
 * - one send a minute, at most 5 an hour
 * - 5 wrong guesses burn the code
 */

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_SENDS_PER_HOUR = 5;
const OTP_MAX_TRIES = 5;

function sameText(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

function otpHash(collection, code) {
  return sign(`${collection}:${code}`);
}

/**
 * Create and record a fresh code. Returns `{ code }`, or `{ waitSeconds }`
 * when asked again too soon. The caller mails the code.
 */
export async function issueOtp(collection) {
  const now = Date.now();
  let result;

  await updateCollection(collection, ([previous]) => {
    const windowStart = previous && now - previous.windowStart < 3600000 ? previous.windowStart : now;
    const sends = previous && windowStart === previous.windowStart ? previous.sends : 0;

    if (previous && now - previous.sentAt < OTP_RESEND_MS) {
      result = { waitSeconds: Math.ceil((OTP_RESEND_MS - (now - previous.sentAt)) / 1000) };
      return [previous];
    }
    if (sends >= OTP_MAX_SENDS_PER_HOUR) {
      result = { waitSeconds: Math.ceil((3600000 - (now - windowStart)) / 1000) };
      return [previous];
    }

    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    result = { code };
    return [
      {
        hash: otpHash(collection, code),
        sentAt: now,
        expiresAt: now + OTP_TTL_MS,
        tries: 0,
        windowStart,
        sends: sends + 1,
      },
    ];
  });

  return result;
}

/** Undo a code whose email could not be sent, so the cooldown does not apply. */
export async function withdrawOtp(collection) {
  await updateCollection(collection, ([previous]) =>
    previous ? [{ ...previous, hash: '', sentAt: 0, expiresAt: 0 }] : [],
  );
}

/**
 * Check a code and use it up. Resolves when it is right; otherwise throws an
 * error whose message can be shown to the visitor.
 */
export async function consumeOtp(collection, code) {
  const given = String(code || '').trim();
  if (!/^\d{6}$/.test(given)) throw new Error('Enter the 6-digit code from the email.');

  let outcome = 'missing';
  await updateCollection(collection, ([entry]) => {
    if (!entry?.hash) return entry ? [entry] : [];
    if (Date.now() > entry.expiresAt) {
      outcome = 'expired';
      return [{ ...entry, hash: '' }];
    }
    if (entry.tries >= OTP_MAX_TRIES) {
      outcome = 'locked';
      return [{ ...entry, hash: '' }];
    }
    if (!sameText(otpHash(collection, given), entry.hash)) {
      const tries = entry.tries + 1;
      outcome = tries >= OTP_MAX_TRIES ? 'locked' : 'wrong';
      return [{ ...entry, tries, hash: tries >= OTP_MAX_TRIES ? '' : entry.hash }];
    }
    outcome = 'ok';
    return [];
  });

  const messages = {
    missing: 'No active code. Please request a new one.',
    expired: 'This code has expired. Please request a new one.',
    locked: 'Too many wrong attempts. Please request a new code.',
    wrong: 'That code is not correct. Please check the email and try again.',
  };
  if (outcome !== 'ok') throw new Error(messages[outcome]);
}

/** Forget any code still on record (after a successful reset). */
export async function clearOtp(collection) {
  await resetCollection(collection).catch(() => {});
}
