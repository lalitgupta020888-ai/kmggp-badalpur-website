'use server';

import { clearCaseLookups, guardForm, lookupAllowed, lookupAllowedForCase } from '@/lib/server/form-guard';
import { cleanRef, createGrievance, findGrievancePublic } from '@/lib/server/igrs';
import { letterUrl } from '@/lib/server/igrs-letters';
import { notifyNewGrievance } from '@/lib/server/igrs-mail';

/** Hide raw database errors from visitors; keep validation messages. */
function friendly(error, fallback) {
  return String(error?.message || '').startsWith('[supabase]') || !error?.message ? fallback : error.message;
}

/** Public: submit a grievance. Returns `{ grievance }` or `{ error }`. */
export async function submitGrievance(type, data) {
  const guard = await guardForm('igrs', data);
  // A bot that filled the hidden field gets a believable receipt and nothing is stored.
  if (guard.silent) {
    return { grievance: { type, refNumber: 'GR' + Date.now().toString(36).toUpperCase(), status: 'Pending' } };
  }
  if (!guard.ok) return { error: guard.error || 'Could not save your grievance. Please try again.' };

  try {
    const grievance = await createGrievance(type, data);
    // Saved first; emails are best-effort and never fail the submission.
    await notifyNewGrievance(grievance).catch((error) => console.error('[igrs] mail failed:', error));
    return { grievance };
  } catch (error) {
    // Validation messages are the visitor's to fix; only real failures are logged.
    if (friendly(error, '') === '') console.error('[igrs] submit failed:', error);
    return { error: friendly(error, 'Could not save your grievance. Please try again.') };
  }
}

/** Public: a grievance's status, by reference number and last 4 mobile digits. */
export async function lookupGrievance(refNumber, phoneDigits) {
  const gate = await lookupAllowed();
  if (!gate.allowed) {
    return { error: `Too many look-ups from your connection. Please try again in about ${gate.retryAfterMinutes} minutes.` };
  }
  try {
    const ref = cleanRef(refNumber);
    const digits = String(phoneDigits || '').trim();
    if (!ref || !/^\d{4}$/.test(digits)) return { grievance: null };

    // Counted for made-up numbers too, so the limit does not reveal real ones.
    if (!(await lookupAllowedForCase(ref))) {
      return { error: 'Too many attempts for this reference number. Please try again tomorrow, or contact the institute office.' };
    }
    const grievance = await findGrievancePublic(ref, digits);
    if (!grievance) return { grievance: null };

    await clearCaseLookups(ref);
    // Letters open through signed links, handed out only to whoever got here.
    grievance.history = grievance.history.map((h) =>
      h.letter?.file ? { ...h, letter: { name: h.letter.name, url: letterUrl(h.letter.file) } } : h,
    );
    return { grievance };
  } catch (error) {
    console.error('[igrs] lookup failed:', error);
    return { error: 'Could not check the status right now. Please try again.' };
  }
}
