/** Keeps a half-filled job form in this browser, so leaving the page never loses it. One per person and job. */
const KEEP_MS = 14 * 86400_000;
export interface KeptDraft<T> { savedAt: number; step: number; values: T }

export const draftKey = (userId: string, jobId?: string) => `jobhub:job-form:${userId}:${jobId || "new"}`;

export const hasContent = (values: { title?: string; description?: string; skills?: unknown[]; requirements?: unknown[]; category?: string }) =>
  !!(values.title?.trim() || values.description?.trim() || values.category || values.skills?.length || values.requirements?.length);

/** Returns nothing for a draft that is damaged, too old, or older than what is saved on the server. */
export const readDraft = <T>(key: string, serverSavedAt?: string): KeptDraft<T> | null => {
  try {
    const draft = JSON.parse(localStorage.getItem(key) || "null") as KeptDraft<T> | null;
    if (!draft?.values || typeof draft.savedAt !== "number") return null;
    const newerOnServer = serverSavedAt ? new Date(serverSavedAt).getTime() > draft.savedAt : false;
    if (newerOnServer || Date.now() - draft.savedAt > KEEP_MS) { localStorage.removeItem(key); return null; }
    return draft;
  } catch { return null; }
};
/** False when the browser refuses, for example in private windows with storage turned off. */
export const keepDraft = <T>(key: string, values: T, step: number) => {
  try { localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), step, values })); return true; } catch { return false; }
};
export const dropDraft = (key: string) => { try { localStorage.removeItem(key); } catch { /* nothing was kept */ } };
