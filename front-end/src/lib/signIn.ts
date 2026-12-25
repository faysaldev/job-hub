/** Only an address inside this site may be opened after signing in, never one that a link made up elsewhere. */
export const safeNext = (value?: string | null): string | null => {
  if (!value || !/^\/(?![/\\])/.test(value) || /[\\\u0000-\u001f]/.test(value)) return null;
  return /^\/(sign-in|sign-up|auth|verify-email|reset-password)(?=[/?#]|$)/.test(value) ? null : value;
};
const withNext = (path: string, next?: string | null, extra: Record<string, string> = {}) => {
  const params = new URLSearchParams(extra), safe = safeNext(next);
  if (safe) params.set("next", safe);
  return params.size ? `${path}?${params}` : path;
};
export type SignUpRole = "seeker" | "recruiter";
/** Sign in, then come back to `next`. */
export const signInPath = (next?: string | null) => withNext("/sign-in", next);
export const signUpPath = (role?: SignUpRole, next?: string | null) => withNext("/sign-up", next, role ? { role } : {});
/** Where to go once signed in: the page someone came from, unless it belongs to the other kind of account. */
export const afterSignIn = (home: string, next?: string | null) => {
  const safe = safeNext(next), area = safe?.match(/^\/(job-seeker|recruiter|admin)(?=[/?#]|$)/)?.[0];
  return safe && (!area || area === home) ? safe : home;
};
