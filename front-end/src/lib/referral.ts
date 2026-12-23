/** Remembers which link brought someone to a job, on this device only, until they apply or 30 days pass. */
const KEY = "jobhub:referrals", KEEP_MS = 30 * 86_400_000;
type Saved = Record<string, { code: string; at: number }>;
export const CODE = /^[A-Za-z0-9_-]{10,20}$/;
const read = (now: number): Saved => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}") as Saved;
    return Object.fromEntries(Object.entries(saved).filter(([, row]) => typeof row?.code === "string" && CODE.test(row.code) && now - row.at < KEEP_MS));
  } catch { return {}; }
};
const write = (saved: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* Storage is off: the referral is simply not remembered. */ } };
export const rememberReferral = (jobId: string, code: string, now = Date.now()) => { if (CODE.test(code)) write({ ...read(now), [jobId]: { code, at: now } }); };
export const referralFor = (jobId: string, now = Date.now()) => read(now)[jobId]?.code;
export const forgetReferral = (jobId: string, now = Date.now()) => { const { [jobId]: _used, ...rest } = read(now); write(rest); };
