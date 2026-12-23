import 'server-only';

/**
 * Removes hidden data from uploaded photos: GPS position, camera and phone
 * details, dates, editing history, embedded thumbnails and comments.
 *
 * The file is edited chunk by chunk and the picture data is copied as it is,
 * so nothing is re-compressed and no quality is lost. Two things are kept
 * because the photo looks wrong without them: the colour profile, and the
 * rotation flag phones use instead of turning the pixels.
 */

const DAMAGED = 'This photo appears to be damaged. Open it, save it again, and upload the new copy.';

export function stripImageMetadata(buffer, ext) {
  if (ext === '.jpg') return stripJpeg(buffer);
  if (ext === '.png') return stripPng(buffer);
  if (ext === '.webp') return stripWebp(buffer);
  return buffer;
}

/* ---------------------------------- EXIF --------------------------------- */

const EXIF_HEADER = Buffer.from('Exif\0\0', 'latin1');

function withoutHeader(exif) {
  return exif.subarray(0, 6).equals(EXIF_HEADER) ? exif.subarray(6) : exif;
}

/** The rotation flag (1–8) in a TIFF block; 1, "as is", if absent or unreadable. */
function readOrientation(tiff) {
  try {
    const little = tiff.toString('latin1', 0, 2) === 'II';
    const u16 = (at) => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at));
    const u32 = (at) => (little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at));
    const start = u32(4);
    const count = u16(start);
    for (let i = 0; i < count; i += 1) {
      const entry = start + 2 + i * 12;
      if (u16(entry) === 0x0112) {
        const value = u16(entry + 8);
        return value >= 1 && value <= 8 ? value : 1;
      }
    }
  } catch {
    // Reading past the end: a malformed block, which is being dropped anyway.
  }
  return 1;
}

/** A TIFF block holding the rotation flag and nothing else. */
function orientationTiff(orientation) {
  const tiff = Buffer.alloc(26);
  tiff.write('MM', 0, 'latin1');
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4); // the first directory starts here
  tiff.writeUInt16BE(1, 8); // one entry
  tiff.writeUInt16BE(0x0112, 10); // Orientation
  tiff.writeUInt16BE(3, 12); // SHORT
  tiff.writeUInt32BE(1, 14); // one value
  tiff.writeUInt16BE(orientation, 18);
  return tiff; // the rest stays zero: value padding and "no next directory"
}

/* ---------------------------------- JPEG --------------------------------- */

const startsWith = (data, text) => data.toString('latin1', 0, text.length) === text;

/** Whether an APPn or comment segment is needed to show the picture. */
function keepJpegSegment(marker, data) {
  if (marker === 0xe0) return startsWith(data, 'JFIF\0');
  if (marker === 0xe2) return startsWith(data, 'ICC_PROFILE\0');
  if (marker === 0xee) return startsWith(data, 'Adobe'); // how colours are stored
  return !((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe);
}

function stripJpeg(buffer) {
  const parts = [];
  let orientation = 1;
  let at = 2; // past the start-of-image marker

  while (at < buffer.length) {
    if (buffer[at] !== 0xff) throw new Error(DAMAGED);
    while (buffer[at] === 0xff) at += 1; // padding is allowed before a marker
    const marker = buffer[at];
    at += 1;
    // End of image. Phones append extra pictures after it, with their own GPS.
    if (marker === undefined || marker === 0xd9) break;

    if (at + 2 > buffer.length) throw new Error(DAMAGED);
    const length = buffer.readUInt16BE(at);
    const end = at + length;
    if (length < 2 || end > buffer.length) throw new Error(DAMAGED);
    const data = buffer.subarray(at + 2, end);

    if (marker === 0xe1 && startsWith(data, 'Exif\0\0') && orientation === 1) {
      orientation = readOrientation(withoutHeader(data));
    }
    if (keepJpegSegment(marker, data)) {
      parts.push(Buffer.from([0xff, marker]), buffer.subarray(at, end));
    }
    at = end;

    if (marker === 0xda) {
      // Compressed picture data runs to the next real marker: FF00 is a
      // literal byte and FFD0–FFD7 are restart points inside the data.
      const from = at;
      while (at < buffer.length) {
        const next = buffer[at + 1];
        if (buffer[at] === 0xff && next !== 0x00 && !(next >= 0xd0 && next <= 0xd7)) break;
        at += 1;
      }
      parts.push(buffer.subarray(from, at));
    }
  }

  const head = [Buffer.from([0xff, 0xd8])];
  if (orientation !== 1) {
    const exif = Buffer.concat([EXIF_HEADER, orientationTiff(orientation)]);
    const intro = Buffer.from([0xff, 0xe1, 0, 0]);
    intro.writeUInt16BE(exif.length + 2, 2);
    // JFIF, when present, has to stay the first segment.
    if (parts[0]?.[1] === 0xe0) head.push(...parts.splice(0, 2));
    head.push(intro, exif);
  }
  return Buffer.concat([...head, ...parts, Buffer.from([0xff, 0xd9])]);
}

/* ---------------------------------- PNG ---------------------------------- */

const PNG_DROP = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME', 'caBX']);

function stripPng(buffer) {
  const parts = [buffer.subarray(0, 8)];
  let at = 8;
  while (at + 12 <= buffer.length) {
    const end = at + 12 + buffer.readUInt32BE(at);
    if (end > buffer.length) throw new Error(DAMAGED);
    const name = buffer.toString('latin1', at + 4, at + 8);
    if (!PNG_DROP.has(name)) parts.push(buffer.subarray(at, end));
    if (name === 'IEND') return Buffer.concat(parts);
    at = end;
  }
  throw new Error(DAMAGED);
}

/* ---------------------------------- WebP --------------------------------- */

const VP8X_EXIF = 0x08;
const VP8X_XMP = 0x04;

function stripWebp(buffer) {
  const parts = [];
  let header = null;
  let at = 12;
  const limit = Math.min(buffer.length, 8 + buffer.readUInt32LE(4));

  while (at + 8 <= limit) {
    const name = buffer.toString('latin1', at, at + 4);
    const size = buffer.readUInt32LE(at + 4);
    const dataEnd = at + 8 + size;
    if (dataEnd > buffer.length) throw new Error(DAMAGED);
    const next = dataEnd + (size % 2); // chunks are padded to an even length

    if (name === 'EXIF') {
      const orientation = readOrientation(withoutHeader(buffer.subarray(at + 8, dataEnd)));
      if (orientation !== 1 && header) {
        const intro = Buffer.from('EXIF\0\0\0\0', 'latin1');
        const tiff = orientationTiff(orientation);
        intro.writeUInt32LE(tiff.length, 4);
        parts.push(intro, tiff);
        header[8] |= VP8X_EXIF;
      }
    } else if (name === 'VP8X') {
      header = Buffer.from(buffer.subarray(at, next)); // a copy: its flags change
      header[8] &= ~(VP8X_EXIF | VP8X_XMP);
      parts.push(header);
    } else if (name !== 'XMP ') {
      parts.push(buffer.subarray(at, next));
    }
    at = next;
  }
  if (!parts.length) throw new Error(DAMAGED);

  const body = Buffer.concat(parts);
  const riff = Buffer.from(buffer.subarray(0, 12));
  riff.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([riff, body]);
}
