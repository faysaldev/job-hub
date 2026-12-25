/** A cell that starts like a formula would be run by a spreadsheet, so it gets a quote in front. */
const cell = (value: unknown) => {
  const text = value instanceof Date ? value.toISOString() : value === undefined || value === null ? "" : String(value);
  const safe = typeof value === "string" && /^[\s]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
/** With a mark at the start, so that Excel reads names in every language right. */
export const toCsv = (head: string[], rows: unknown[][]) => `\uFEFF${[head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
