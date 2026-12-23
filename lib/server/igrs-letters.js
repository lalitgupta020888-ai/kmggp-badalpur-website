import 'server-only';

import { createToken, readToken } from './auth';
import { sbDownloadPrivate, sbEnsurePrivateBucket, sbUploadPrivate, supabaseEnabled } from './supabase';

/**
 * Letters the grievance committee attaches when it updates a case — usually
 * the resolution letter.
 *
 * They are kept in a PRIVATE storage bucket: a letter can name the student
 * and the action taken, so it must not sit at a guessable public URL. The
 * site serves a letter only through /igrs/letter/<file>, to the signed-in
 * committee or through a signed link from the status page, which is given out
 * after the reference number and mobile digits have been checked.
 */

export const LETTER_BUCKET = 'igrs-letters';
// Vercel caps a request body at ~4.5 MB, so the letter must stay under that.
export const LETTER_MAX_BYTES = 4 * 1024 * 1024;

const FILE_NAME = /^(GR[0-9A-Z]{6,30})-(\d{10,16})\.pdf$/;

/** The reference number a stored letter belongs to, or null if malformed. */
export function letterRef(file) {
  return FILE_NAME.exec(String(file || ''))?.[1] || null;
}

/** How long a letter link from the status page keeps working. */
const LINK_TTL_MS = 60 * 60 * 1000;

/** A link that opens this one letter for the next hour. */
export function letterUrl(file) {
  const key = createToken({ role: 'igrs-letter', file, expiresAt: Date.now() + LINK_TTL_MS });
  return `/igrs/letter/${file}?key=${key}`;
}

/** Whether `key` is an unexpired link key for exactly this letter. */
export function letterKeyValid(file, key) {
  const payload = readToken(key);
  return payload?.role === 'igrs-letter' && payload.file === file;
}

/** Validate and store an uploaded PDF. Returns `{ file, name, size }`. */
export async function saveLetter(refNumber, upload) {
  if (!supabaseEnabled()) throw new Error('Letter storage is not configured.');
  if (!upload || typeof upload.arrayBuffer !== 'function' || !upload.size) {
    throw new Error('Choose the PDF letter to upload.');
  }
  if (upload.size > LETTER_MAX_BYTES) throw new Error('The letter must be a PDF under 4 MB.');

  const buffer = Buffer.from(await upload.arrayBuffer());
  // Check the bytes, not the file name: every PDF starts with "%PDF-".
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new Error('Only PDF files can be attached as the letter.');
  }

  const file = `${refNumber}-${Date.now()}.pdf`;
  if (!letterRef(file)) throw new Error('Invalid grievance reference.');

  await sbEnsurePrivateBucket(LETTER_BUCKET, { maxBytes: LETTER_MAX_BYTES, mimeTypes: ['application/pdf'] });
  await sbUploadPrivate(LETTER_BUCKET, file, buffer, 'application/pdf');

  const name =
    String(upload.name || 'letter.pdf')
      .replace(/[^\w\s.()\-ऀ-ॿ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'letter.pdf';
  return { file, name: /\.pdf$/i.test(name) ? name : `${name}.pdf`, size: buffer.length, buffer };
}

export async function readLetter(file) {
  if (!letterRef(file) || !supabaseEnabled()) return null;
  return sbDownloadPrivate(LETTER_BUCKET, file);
}
