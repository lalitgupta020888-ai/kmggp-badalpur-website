import 'server-only';

import { cookies } from 'next/headers';
import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

import { isSessionRevoked, revokeSession } from './revoked-sessions';
import { readCollectionStrict, updateCollection } from './store';

const scrypt = promisify(scryptCallback);

export const SESSION_COOKIE = 'kmggp_admin_session';

/** How long a signed-in session stays valid, in seconds. */
const SESSION_TTL = 60 * 60 * 8;

/** Where a password changed from inside the panel is kept. */
const CREDENTIALS_COLLECTION = 'admin-credentials';

/**
 * The signing key for session cookies.
 *
 * In production this must come from the environment. Falling back to a fixed
 * string there would let anyone who has read the source mint their own admin
 * session, so we refuse to sign anything instead. In development a stable
 * throwaway key keeps you logged in across restarts.
 */
function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET is missing or shorter than 32 characters. Generate one with ' +
        '`node scripts/admin-password.mjs --secret` and set it in the hosting environment.',
    );
  }
  return 'development-only-session-secret-not-for-production';
}

/* -------------------------------------------------------------------------- */
/* Passwords                                                                  */
/* -------------------------------------------------------------------------- */

/** Hash a plaintext password into the `scrypt:<salt>:<hash>` form we store. */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;

  const [scheme, salt, expected] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !expected) return false;

  const derived = await scrypt(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  // timingSafeEqual throws on a length mismatch, so guard it first.
  if (expectedBuffer.length !== derived.length) return false;
  return timingSafeEqual(derived, expectedBuffer);
}

/**
 * Every account the login form accepts.
 *
 * The main admin ("admin" record) can rotate its password from inside the panel;
 * until it does, the value seeded through `ADMIN_USERNAME`/`ADMIN_PASSWORD_HASH`
 * is used. Any further records in the collection (for example a test account)
 * are extra logins with the same rights.
 */
async function allAccounts() {
  // Strict: if the store is unreachable, refuse sign-in rather than fall back
  // to the seeded env password, which may be one the admin has since retired.
  const saved = (await readCollectionStrict(CREDENTIALS_COLLECTION)) || [];
  // Older stores held a single record without an id — that one is the main admin.
  const mainSaved = saved.find((record) => record.id === 'admin' || !record.id);
  const main = mainSaved?.passwordHash
    ? { username: mainSaved.username || 'admin', passwordHash: mainSaved.passwordHash }
    : {
        username: process.env.ADMIN_USERNAME || 'admin',
        passwordHash: process.env.ADMIN_PASSWORD_HASH || '',
      };

  const extras = saved
    .filter((record) => record !== mainSaved && record.username && record.passwordHash)
    .map((record) => ({ username: record.username, passwordHash: record.passwordHash }));

  return [main, ...extras].filter((account) => account.passwordHash);
}

/** The main admin's username, as the login form expects it. */
export async function mainAdminUsername() {
  const saved = (await readCollectionStrict(CREDENTIALS_COLLECTION)) || [];
  const mainSaved = saved.find((record) => record.id === 'admin' || !record.id);
  return mainSaved?.passwordHash ? mainSaved.username || 'admin' : process.env.ADMIN_USERNAME || 'admin';
}

/** Every account that can sign in, for the Settings page. No password hashes. */
export async function listAdminAccounts() {
  const main = (await mainAdminUsername()).toLowerCase();
  const saved = (await readCollectionStrict(CREDENTIALS_COLLECTION)) || [];
  return (await allAccounts()).map(({ username }) => ({
    username,
    main: username.toLowerCase() === main,
    updatedAt: saved.find((record) => record.username === username)?.updatedAt || null,
  }));
}

/**
 * Delete an extra account. Its sessions end at once, because a session is only
 * valid while its account exists. The main admin can never be removed.
 */
export async function removeAdminAccount(username) {
  const given = String(username || '').toLowerCase();
  await updateCollection(CREDENTIALS_COLLECTION, (items) => {
    const mainSaved = items.find((record) => record.id === 'admin' || !record.id);
    const rest = items.filter(
      (record) => record === mainSaved || String(record.username || '').toLowerCase() !== given,
    );
    if (rest.length === items.length) throw new Error('That account was not found.');
    return rest;
  });
}

/** Whether an admin password has been configured at all. */
export async function isAdminConfigured() {
  return (await allAccounts()).length > 0;
}

/**
 * Set a new password for the signed-in account `username` — the main admin or
 * one of the extra accounts — leaving every other account untouched.
 */
export async function setCredentials(username, password) {
  const passwordHash = await hashPassword(password);
  const given = String(username || '').toLowerCase();

  await updateCollection(CREDENTIALS_COLLECTION, (items) => {
    const updatedAt = new Date().toISOString();
    const mainSaved = items.find((record) => record.id === 'admin' || !record.id);
    const mainName = mainSaved?.passwordHash
      ? mainSaved.username || 'admin'
      : process.env.ADMIN_USERNAME || 'admin';
    const extras = items.filter((record) => record !== mainSaved && record.id);

    if (given === String(mainName).toLowerCase()) {
      return [{ id: 'admin', username: mainName, passwordHash, updatedAt }, ...extras];
    }

    const index = items.findIndex(
      (record) => record !== mainSaved && String(record.username || '').toLowerCase() === given,
    );
    if (index === -1) throw new Error('Could not find your account to update.');
    return items.map((record, i) => (i === index ? { ...record, passwordHash, updatedAt } : record));
  });
}

/** Check a username and password against every configured account. */
export async function checkCredentials(username, password) {
  const accounts = await allAccounts();
  const given = String(username || '').toLowerCase();

  let ok = false;
  // Check every account every time, so timing does not reveal which usernames exist.
  for (const account of accounts) {
    const passwordOk = await verifyPassword(password, account.passwordHash);
    const usernameOk = safeEqual(given, account.username.toLowerCase());
    if (passwordOk && usernameOk) ok = true;
  }
  return ok;
}

function safeEqual(a, b) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/* -------------------------------------------------------------------------- */
/* Sessions                                                                   */
/* -------------------------------------------------------------------------- */

export function sign(value) {
  return createHmac('sha256', sessionSecret()).update(value).digest('base64url');
}

export function createToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function readToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;

  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  if (!safeEqual(signature, sign(body))) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload?.expiresAt || Date.now() > payload.expiresAt) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * A short fingerprint of the account's current password hash. Sessions carry
 * it, so changing a password (in the panel or through ADMIN_PASSWORD_HASH)
 * signs out every session issued under the old one.
 */
async function credentialVersion(username) {
  const given = String(username || '').toLowerCase();
  const account = (await allAccounts()).find((a) => a.username.toLowerCase() === given);
  return account ? sign(`admin-credential:${account.passwordHash}`).slice(0, 22) : null;
}

/** Issue a session cookie for `username`. */
export async function startSession(username) {
  const version = await credentialVersion(username);
  if (!version) throw new Error('Unknown admin account.');
  const token = createToken({
    // The IGRS committee cookie is signed with the same key; the role keeps
    // one from being replayed as the other.
    role: 'admin',
    username,
    version,
    issuedAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL * 1000,
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL,
  });
}

/**
 * End the session held in `cookieName`: refuse it from now on, wherever a
 * copy may be, and clear it from this browser.
 */
export async function endCookieSession(cookieName) {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  const payload = readToken(token);
  jar.delete(cookieName);
  if (!payload) return;
  try {
    await revokeSession(token, payload.expiresAt);
  } catch (error) {
    // Still signed out here; a copied cookie would last until it expires.
    console.error('[auth] could not revoke the session:', error);
  }
}

/** Sign the admin out. */
export function endSession() {
  return endCookieSession(SESSION_COOKIE);
}

/** The signed-in admin, or `null`. Safe to call from anywhere on the server. */
export async function getSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const payload = readToken(token);
  if (payload?.role !== 'admin' || !payload.version) return null;
  try {
    // A changed password, a removed account or signing out ends the session.
    const [current, revoked] = await Promise.all([
      credentialVersion(payload.username),
      isSessionRevoked(token),
    ]);
    return !revoked && current && safeEqual(current, payload.version) ? payload : null;
  } catch (error) {
    // Store unreachable: treat as signed out rather than trust a stale cookie.
    console.error('[auth] could not check the session:', error);
    return null;
  }
}

/**
 * Assert that the caller is signed in.
 *
 * Every server action and route handler that reads or changes admin data must
 * call this itself. The admin layout also checks, but a layout guard only
 * covers page rendering — it does nothing for a request posted straight at an
 * action, so relying on it alone would leave every action open to the public.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) throw new Error('Not authorised');
  return session;
}
