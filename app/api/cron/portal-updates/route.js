import { timingSafeEqual } from 'node:crypto';

import { syncPortals } from '@/lib/server/portals';

/**
 * Daily refresh of the government-portal updates, called by Vercel Cron (see
 * vercel.json). Vercel signs the request with `Authorization: Bearer
 * $CRON_SECRET`, and nothing else can call this. If CRON_SECRET is not set
 * every call is refused; "Sync now" in the admin panel still works.
 */

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

function authorised(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('[portals] CRON_SECRET is not set, so the scheduled sync is refused.');
    return false;
  }
  const given = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request) {
  if (!authorised(request)) return new Response('Unauthorized', { status: 401 });

  try {
    const status = await syncPortals({ force: true });
    return Response.json({ ok: true, status });
  } catch (error) {
    console.error('[portals] cron sync failed:', error);
    return Response.json({ ok: false, error: 'Sync failed' }, { status: 500 });
  }
}
