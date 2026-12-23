import { z } from "zod";

/** Only plain web links may be stored or shown; schemes such as javascript: run code when clicked. */
export const isWebLink = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return false;
  try { return Boolean(new URL(value).hostname); } catch { return false; }
};

/** "example.com/me" becomes "https://example.com/me"; anything that is not a web address is rejected. */
const toWebLink = (value: string): string | null => {
  const text = value.trim();
  if (!text) return "";
  if (/^(javascript|data|vbscript|file|blob|about|mailto|tel):/i.test(text)) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  return isWebLink(candidate) && new URL(candidate).hostname.includes(".") ? candidate : null;
};

const link = (parse: (value: string) => string | null, message: string) =>
  z.string().max(2048).transform((value, context) => {
    const result = parse(value);
    if (result === null) { context.addIssue({ code: "custom", message }); return z.NEVER; }
    return result;
  });

export const webLink = link(toWebLink, "Enter a web address starting with https://");
/** Social links also accept a bare username, which is expanded to the site's profile address. */
export const socialLink = (profileBase: string) => link((value) => {
  const handle = /^@?([\w.-]{1,100})$/.exec(value.trim())?.[1];
  return handle && !/\.(com|org|net|io|dev|me|co)$/i.test(handle) ? `${profileBase}${handle}` : toWebLink(value);
}, "Enter a profile link or username");
