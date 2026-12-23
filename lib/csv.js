/**
 * One CSV cell: always quoted, and never a formula.
 *
 * Excel and Google Sheets run a cell that starts with = + - or @ (or a tab or
 * line break before one) as a formula, even when it is quoted. Exports carry
 * text typed by the public, so such a cell gets a leading apostrophe, which
 * makes the spreadsheet treat it as plain text.
 */
export function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
