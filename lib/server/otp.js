import 'server-only';

import { randomInt, timingSafeEqual } from 'node:crypto';

import { sign } from './auth';
import { resetCollection, updateCollection } from './store';

/**
 * One-time password-reset codes, shared by every login that has a
 * "Forgot password" screen (the CMS admin and the IGRS committee).
 *
 * Each login keeps its own collection, so a code mailed for one can never be
 * used on the other. Only an HMAC of each code is stored.
 *
 * - 6 digits, valid for 10 minutes, usable once
 * - asking again does NOT cancel the earlier code: up to 5 live codes are
 *   kept, so a stranger pressing "send" cannot void the real admin's code
 * - per-visitor send and guess limits are applied by the callers (see
 *   lib/server/throttle.js); the caps here are site-wide backstops that
 *   protect the inbox and bound guessing across many IPs
 */

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_LIVE_CODES = 5;
const HOUR = 3600 * 1000;
const MAX_SENDS_PER_HOUR = 30; // all visitors together, to protect the inbox
const MAX_WRONG_PER_HOUR = 50; // all visitors together; then every code is burnt

function sameText(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

function otpHash(collection, code) {
  return sign(`${collection}:${code}`);
}

/** The stored state, upgrading the older single-code record. */
function stateOf(record, now) {
  const state = {
    codes: Array.isArray(record?.codes) ? record.codes : [],
    sendWindow: record?.sendWindow || 0,
    sends: record?.sends || 0,
    wrongWindow: record?.wrongWindow || 0,
    wrong: record?.wrong || 0,
  };
  if (record?.hash && record.expiresAt) state.codes.push({ hash: record.hash, expiresAt: record.expiresAt });
  state.codes = state.codes.filter((c) => c?.hash && c.expiresAt > now);
  if (now - state.sendWindow >= HOUR) Object.assign(state, { sendWindow: now, sends: 0 });
  if (now - state.wrongWindow >= HOUR) Object.assign(state, { wrongWindow: now, wrong: 0 });
  return state;
}

/**
 * Create and record a fresh code. Returns `{ code }`, or `{ waitSeconds }`
 * when the site-wide hourly cap is reached. The caller mails the code.
 */
export async function issueOtp(collection) {
  const now = Date.now();
  let result;

  await updateCollection(collection, ([previous]) => {
    const state = stateOf(previous, now);
    if (state.sends >= MAX_SENDS_PER_HOUR) {
      result = { waitSeconds: Math.ceil((HOUR - (now - state.sendWindow)) / 1000) };
      return [state];
    }
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    result = { code };
    state.codes = [...state.codes, { hash: otpHash(collection, code), expiresAt: now + OTP_TTL_MS }].slice(
      -MAX_LIVE_CODES,
    );
    state.sends += 1;
    return [state];
  });

  return result;
}

/** Undo a code whose email could not be sent. */
export async function withdrawOtp(collection, code) {
  const hash = otpHash(collection, code);
  await updateCollection(collection, ([previous]) => {
    if (!previous) return [];
    const state = stateOf(previous, Date.now());
    state.codes = state.codes.filter((c) => !sameText(c.hash, hash));
    state.sends = Math.max(0, state.sends - 1);
    return [state];
  });
}

/**
 * Check a code and use it up (with every other live code). Resolves when it
 * is right; otherwise throws an error whose message can be shown.
 */
export async function consumeOtp(collection, code) {
  const given = String(code || '').trim();
  if (!/^\d{6}$/.test(given)) throw new Error('Enter the 6-digit code from the email.');
  const hash = otpHash(collection, given);
  const now = Date.now();

  let outcome = 'missing';
  await updateCollection(collection, ([previous]) => {
    const state = stateOf(previous, now);
    if (state.wrong >= MAX_WRONG_PER_HOUR) {
      outcome = 'locked';
      return [{ ...state, codes: [] }];
    }
    if (!state.codes.length) {
      outcome = 'missing';
      return [state];
    }
    if (state.codes.some((c) => sameText(c.hash, hash))) {
      outcome = 'ok';
      return [{ ...state, codes: [] }];
    }
    state.wrong += 1;
    outcome = state.wrong >= MAX_WRONG_PER_HOUR ? 'locked' : 'wrong';
    return [{ ...state, codes: outcome === 'locked' ? [] : state.codes }];
  });

  const messages = {
    missing: 'No active code, or it has expired. Please request a new one.',
    locked: 'Too many wrong codes have been tried. Please request a new code a little later.',
    wrong: 'That code is not correct. Please check the latest email and try again.',
  };
  if (outcome !== 'ok') throw new Error(messages[outcome]);
}

/** Forget every code still on record (after a successful reset). */
export async function clearOtp(collection) {
  await resetCollection(collection).catch(() => {});
}
