import 'server-only';

import { createHash } from 'node:crypto';

import { readCollectionStrict, updateCollection } from './store';
import { sbRest, supabaseEnabled } from './supabase';

/**
 * Sessions ended by signing out, for both the CMS and the IGRS committee.
 *
 * A session is a signed cookie, so deleting it from the browser does nothing
 * to a copy somebody else holds. Signing out records it here until it would
 * have expired, and the session checks refuse anything listed.
 */

const TABLE = 'kmggp_revoked_sessions';
/** Used only without Supabase (local development). */
const COLLECTION = 'revoked-sessions';

/**
 * Only the signature is hashed: it is the part an attacker cannot vary, so
 * no re-spelling of the cookie gives a different id. The cookie itself is
 * never stored.
 */
function idOf(token) {
  const signature = String(token || '').split('.')[1] || '';
  return createHash('sha256').update(signature).digest('hex');
}

/** Refuse `token` from now on. `expiresAt` is its own expiry, in ms. */
export async function revokeSession(token, expiresAt) {
  const id = idOf(token);
  const now = Date.now();

  if (!supabaseEnabled()) {
    await updateCollection(COLLECTION, (items) => [
      ...items.filter((item) => item.expiresAt > now && item.id !== id),
      { id, expiresAt },
    ]);
    return;
  }

  await sbRest(TABLE, {
    method: 'POST',
    body: { id, expires_at: new Date(expiresAt).toISOString() },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
  // Expired cookies are refused anyway, so their rows can go.
  await sbRest(`${TABLE}?expires_at=lt.${encodeURIComponent(new Date(now).toISOString())}`, {
    method: 'DELETE',
  }).catch(() => {});
}

/** Whether `token` was signed out. Throws if that cannot be checked. */
export async function isSessionRevoked(token) {
  const id = idOf(token);
  if (!supabaseEnabled()) {
    return ((await readCollectionStrict(COLLECTION)) || []).some((item) => item.id === id);
  }
  return (await sbRest(`${TABLE}?id=eq.${id}&select=id`)).length > 0;
}
