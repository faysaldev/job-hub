export const PLACEHOLDERS = ["candidate_name", "job_title", "company_name"] as const;
export type PlaceholderValues = Record<(typeof PLACEHOLDERS)[number], string>;
const token = /\{\{\s*([^{}]*?)\s*\}\}/g;

/** A typo such as {{candidat_name}} must be caught while writing, not reach a candidate. */
export const unknownPlaceholders = (text: string) =>
  [...text.matchAll(token)].map((match) => match[1]).filter((name) => !(PLACEHOLDERS as readonly string[]).includes(name));

export const renderMessage = (text: string, values: PlaceholderValues) =>
  text.replace(token, (whole, name: keyof PlaceholderValues) => values[name] ?? whole);
