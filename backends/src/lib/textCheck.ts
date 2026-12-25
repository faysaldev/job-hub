import { escapeRegex } from "./query";

const RUDE = /(?<!\p{L})(fuck\p{L}*|motherfuck\p{L}*|shit\p{L}*|bullshit|bitch\p{L}*|bastards?|assholes?|arseholes?|cunts?|dickheads?|wankers?|sluts?|whores?|retard(ed|s)?|faggots?|nigg(er|a)s?)(?!\p{L})/iu;
const TITLED = /(?<!\p{L})(Mr|Mrs|Ms|Miss|Mister|Dr|Prof)\.?\s+\p{Lu}\p{L}+/u;

/** A first look at a text for staff, by plain rules: known team names, "Mr Smith", and a list of rude words.
 * It can miss things and can be wrong, so it only points; a person decides. */
export const checkText = (texts: Array<string | undefined>, people: string[] = []) => {
  const text = texts.filter(Boolean).join("\n");
  const parts = [...new Set(people.flatMap((name) => name.trim().split(/\s+/)).filter((part) => [...part].length > 2))];
  // Names keep their capital, so that "will" is not taken for Will.
  const named = parts.some((part) => new RegExp(`(?<!\\p{L})${escapeRegex(part, 80)}(?!\\p{L})`, "u").test(text) && /^\p{Lu}/u.test(part));
  return { names: named || TITLED.test(text), rude: RUDE.test(text) };
};
