import { escapeRegex } from "../../lib/query";
const LEGAL = /\b(incorporated|inc|limited|ltd|llc|llp|plc|corp|corporation|company|co|gmbh|pvt|private|group|the)\b/g;
/** "Acme, Inc." and "ACME" are the same employer. */
export const employerKey = (name = "") => {
  const plain = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return plain.replace(LEGAL, " ").replace(/\s+/g, " ").trim() || plain;
};
/** Errs on the side of hiding: "Acme" also covers "Acme Bangladesh". */
export const sameEmployer = (a?: string, b?: string) => {
  const [x, y] = [employerKey(a), employerKey(b)];
  return !!x && !!y && (x === y || `${x} `.startsWith(`${y} `) || `${y} `.startsWith(`${x} `));
};
/** A headline is free text. One that names the person or an employer of theirs is left out altogether. */
export const safeHeadline = (headline: string | undefined, name: string, employers: string[]) => {
  if (!headline?.trim()) return undefined;
  const words = [...name.split(/\s+/).filter((word) => word.length > 2), ...employers.map((employer) => employerKey(employer))].filter(Boolean);
  const plain = ` ${employerKey(headline)} ${headline.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const named = words.some((word) => new RegExp(`(^|\\s)${escapeRegex(word.toLowerCase(), 500)}(\\s|$)`, "u").test(plain));
  return named || /@|https?:|www\.|\d{6,}/i.test(headline) ? undefined : headline.trim().slice(0, 120);
};
