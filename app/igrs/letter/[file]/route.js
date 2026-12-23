import { lookupAllowed } from '@/lib/server/form-guard';
import { findLetter } from '@/lib/server/igrs';
import { getIgrsSession } from '@/lib/server/igrs-auth';
import { letterKeyValid, letterRef, readLetter } from '@/lib/server/igrs-letters';

/**
 * Serves a committee letter from the private bucket.
 *
 * It opens for the signed-in committee, or with the signed key the status page
 * puts in its links (valid for an hour). The file name alone is not enough.
 * The grievance's history must also list the file.
 */
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { file } = await params;
  const ref = letterRef(file);
  if (!ref) return new Response('Not found', { status: 404 });

  const key = new URL(request.url).searchParams.get('key');
  if (!letterKeyValid(file, key) && !(await getIgrsSession())) {
    return new Response('This link has expired. Check the grievance status again to open the letter.', { status: 403 });
  }

  // Shares the status page's per-IP allowance.
  const gate = await lookupAllowed();
  if (!gate.allowed) {
    return new Response('Too many requests', { status: 429, headers: { 'Retry-After': String(gate.retryAfterSeconds) } });
  }

  try {
    const letter = await findLetter(ref, file);
    if (!letter) return new Response('Not found', { status: 404 });

    const bytes = await readLetter(file);
    if (!bytes) return new Response('Not found', { status: 404 });

    const name = String(letter.name || 'letter.pdf').replace(/["\\\r\n]/g, '');
    return new Response(bytes, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(bytes.length),
        'Content-Disposition': `inline; filename="${ref}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`,
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch (error) {
    console.error('[igrs] letter failed:', error);
    return new Response('Could not load the letter', { status: 502 });
  }
}
