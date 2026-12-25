/** The visitor's choice about optional storage. Everything JobHub cannot work without is always allowed. */
export type Choice = "all" | "necessary";
const KEY = "jobhub:storage-choice";
export const CONSENT_EVENT = "jobhub:storage-choice";
export const storageChoice = (): Choice | null => {
  try { const saved = localStorage.getItem(KEY); return saved === "all" || saved === "necessary" ? saved : null; } catch { return null; }
};
export const chooseStorage = (choice: Choice) => {
  try {
    localStorage.setItem(KEY, choice);
    if (choice === "necessary") localStorage.removeItem("jobhub:referrals");
  } catch { /* Storage is off, so nothing optional can be kept either. */ }
  window.dispatchEvent(new Event(CONSENT_EVENT));
};
