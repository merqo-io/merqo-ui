const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /[",\r\n]/;

/** Escapes one CSV cell; strings that a spreadsheet would run as a formula get a leading single quote (OWASP). */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = typeof value === "string" ? value : String(value);
  if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: unknown[][], opts: { eol?: string } = {}): string {
  const eol = opts.eol ?? "\r\n";
  return rows.map((row) => row.map(csvCell).join(",")).join(eol);
}
