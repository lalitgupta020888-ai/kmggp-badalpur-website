import 'server-only';

import { cookies } from 'next/headers';
import { timingSafeEqual } from 'node:crypto';

import {
  createToken,
  hashPassword,
  mainAdminPasswordHash,
  readToken,
  verifyPassword,
} from './auth';
import { clearOtp, consumeOtp, issueOtp as issueCode, withdrawOtp as withdrawCode } from './otp';
import { readCollectionStrict, writeCollection } from './store';

/**
 * Sign-in for the IGRS grievance committee — separate from the CMS admin.
 *
 * - One account, user ID `admin`. It starts with the main CMS admin's current
 *   password; the first successful sign-in copies that hash into its own
 *   record, so from then on the two passwords are independent.
 * - Its own session cookie, so a committee login grants no CMS rights and a
 *   CMS login grants no access to grievances.
 * - The session carries the credential version, so resetting the password
 *   signs out every other device straight away.
 * - "Forgot password" mails a one-time code to the college inbox only — never
 *   to an address typed into the form.
 */

export const IGRS_USERNAME = 'admin';
const IGRS_COOKIE = 'kmggp_igrs_session';
const CREDENTIALS = 'igrs-credentials';
const OTP_COLLECTION = 'igrs-otp';

const SESSION_TTL = 60 * 60 * 8; // 8 hours
const REMEMBER_TTL = 60 * 60 * 24 * 7; // 7 days


export const MIN_PASSWORD = 8;

/** The inbox that receives password-reset codes. */
export function recoveryEmail() {
  return process.env.IGRS_RECOVERY_EMAIL || 'ggpbad@gmail.com';
}

/** `gg****@gmail.com` — enough to recognise the inbox without publishing it. */
export function maskedRecoveryEmail() {
  const [user, domain] = recoveryEmail().split('@');
  const visible = user.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(3, user.length - 2))}@${domain}`;
}

/* -------------------------------- Account -------------------------------- */

/** `{ passwordHash, version, stored }` — strict, so an outage never falls back. */
async function account() {
  const saved = (await readCollectionStrict(CREDENTIALS)) || [];
  const record = saved.find((r) => r.id === 'igrs' && r.passwordHash);
  if (record) return { passwordHash: record.passwordHash, version: record.updatedAt || 'v1', stored: true };
  return { passwordHash: await mainAdminPasswordHash(), version: 'inherited', stored: false };
}

async function storePassword(passwordHash) {
  const updatedAt = new Date().toISOString();
  await writeCollection(CREDENTIALS, [{ id: 'igrs', username: IGRS_USERNAME, passwordHash, updatedAt }]);
  return updatedAt;
}

function sameText(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

/** Whether these credentials open the committee dashboard. */
export async function checkIgrsLogin(username, password) {
  const current = await account();
  if (!current.passwordHash) return { ok: false, configured: false };

  // Always run the password check, so timing does not reveal a wrong user ID.
  const passwordOk = await verifyPassword(String(password || ''), current.passwordHash);
  const userOk = sameText(String(username || '').trim().toLowerCase(), IGRS_USERNAME);
  if (!passwordOk || !userOk) return { ok: false, configured: true };

  // First sign-in: freeze the inherited password as the committee's own.
  let version = current.version;
  if (!current.stored) version = await storePassword(current.passwordHash);
  return { ok: true, version };
}

/* -------------------------------- Session -------------------------------- */

export async function startIgrsSession(version, remember = false) {
  const ttl = remember ? REMEMBER_TTL : SESSION_TTL;
  const token = createToken({
    role: 'igrs',
    username: IGRS_USERNAME,
    version,
    issuedAt: Date.now(),
    expiresAt: Date.now() + ttl * 1000,
  });
  const jar = await cookies();
  jar.set(IGRS_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ttl,
  });
}

export async function endIgrsSession() {
  const jar = await cookies();
  jar.delete(IGRS_COOKIE);
}

/** The committee session, or null if absent, expired or outdated by a reset. */
export async function getIgrsSession() {
  const jar = await cookies();
  const payload = readToken(jar.get(IGRS_COOKIE)?.value);
  if (payload?.role !== 'igrs') return null;
  try {
    const current = await account();
    return current.version === payload.version ? payload : null;
  } catch {
    return null;
  }
}

/** Change the password while signed in (needs the current one). */
export async function changeIgrsPassword(currentPassword, nextPassword) {
  const current = await account();
  if (!(await verifyPassword(String(currentPassword || ''), current.passwordHash))) {
    throw new Error('Your current password is not correct.');
  }
  return storePassword(await hashPassword(nextPassword));
}

/* ---------------------------------- OTP ---------------------------------- */

/** Mail-a-code step; see lib/server/otp.js. `{ code }` or `{ waitSeconds }`. */
export function issueOtp() {
  return issueCode(OTP_COLLECTION);
}

/** Undo a code whose email could not be sent, so the cooldown does not apply. */
export function withdrawOtp() {
  return withdrawCode(OTP_COLLECTION);
}

/** Check a code and, if right, set the new password. Throws a friendly error. */
export async function resetWithOtp(code, nextPassword) {
  await consumeOtp(OTP_COLLECTION, code);
  await storePassword(await hashPassword(nextPassword));
  await clearOtp(OTP_COLLECTION);
}

/** Shared password rule for reset and change. Returns an error or ''. */
export function passwordProblem(next, confirm) {
  const value = String(next || '');
  if (value.length < MIN_PASSWORD) return `Choose a password of at least ${MIN_PASSWORD} characters.`;
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use both letters and numbers in the password.';
  if (value !== String(confirm || '')) return 'The two passwords do not match.';
  return '';
}
