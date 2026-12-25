/** Pure, shared display helpers. Never render an invalid or $0-$0 compensation band. */
export const hasValidSalary = (min?: number | null, max?: number | null): boolean => {
  const lower = Number(min);
  const upper = Number(max);
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower < 0 || upper < 0) return false;
  return (lower > 0 || upper > 0) && (lower === 0 || upper === 0 || upper >= lower);
};

const periodSuffix: Record<string, string> = {
  hourly: '/hr', daily: '/day', weekly: '/wk', monthly: '/mo', yearly: '/yr',
};

/** Dollars use the sign; other currencies show their code, which is never ambiguous. */
const money = (amount: number, compact: boolean, currency: string) => {
  const symbol = currency === 'USD' ? '$' : `${currency} `;
  if (compact && amount >= 1000) {
    const kilo = amount / 1000;
    return `${symbol}${Number(kilo.toFixed(1)).toLocaleString('en-US')}k`;
  }
  return `${symbol}${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};

export function formatJobSalary(
  min?: number | null, max?: number | null, period?: string | null, compact = false,
  currency?: string | null,
): string {
  if (!hasValidSalary(min, max)) return 'Salary not specified';
  const lower = Number(min);
  const upper = Number(max);
  const code = currency || 'USD';
  const suffix = period ? periodSuffix[period] || '' : '';
  if (!lower) return `Up to ${money(upper, compact, code)}${suffix}`;
  if (!upper) return `From ${money(lower, compact, code)}${suffix}`;
  return `${money(lower, compact, code)} – ${money(upper, compact, code)}${suffix}`;
}

const PERIOD_WORDS: Record<string, string> = { hourly: " an hour", daily: " a day", weekly: " a week", monthly: " a month", yearly: " a year" };
export interface PaidJob { salaryMin?: number | null; salaryMax?: number | null; salaryPeriod?: string | null; salaryCurrency?: string | null }
/** "$62k to $84k a year", or "" when no pay is given. Without `period` only the amounts. */
export const jobPay = (job: PaidJob, period = true) => !hasValidSalary(job.salaryMin, job.salaryMax) ? "" :
  formatJobSalary(job.salaryMin, job.salaryMax, null, true, job.salaryCurrency).replace(" – ", " to ") + (period ? PERIOD_WORDS[job.salaryPeriod || ""] || "" : "");
export const openJobsText = (count: number) => count ? `${count.toLocaleString("en-US")} open ${count === 1 ? "job" : "jobs"}` : "No open jobs";

export interface RelatedJobCandidate {
  _id?: string;
  id?: string | number;
  title: string;
  category?: string;
  subcategory?: string;
  locationType?: string;
  skills?: string[];
  createdAt?: string;
  postedAt?: string;
}

/** Rank public results locally; uses the existing paginated GET /job API, with no additional route. */
export function relatedJobs<T extends RelatedJobCandidate>(
  current: RelatedJobCandidate, candidates: T[], limit = 3,
): T[] {
  const normalized = (value?: string) => (value || '').trim().toLowerCase();
  const targetSkills = new Set((current.skills || []).map(normalized).filter(Boolean));
  const currentId = String(current._id || current.id || '');
  const score = (candidate: T) => {
    let relevance = 0;
    if (normalized(current.subcategory) && normalized(candidate.subcategory) === normalized(current.subcategory)) relevance += 8;
    if (normalized(current.category) && normalized(candidate.category) === normalized(current.category)) relevance += 5;
    if (normalized(current.locationType) && normalized(candidate.locationType) === normalized(current.locationType)) relevance += 2;
    relevance += (candidate.skills || []).filter(skill => targetSkills.has(normalized(skill))).length * 2;
    return relevance;
  };
  return candidates
    .filter(candidate => !!(candidate._id || candidate.id) && String(candidate._id || candidate.id) !== currentId)
    .sort((a, b) => score(b) - score(a) || new Date(b.postedAt || b.createdAt || 0).getTime() - new Date(a.postedAt || a.createdAt || 0).getTime())
    .slice(0, Math.max(0, limit));
}
/** "full-time" becomes "Full time". */
export const jobWord = (value?: string) => value === "onsite" ? "On site" : value ? value.charAt(0).toUpperCase() + value.slice(1).replace("-", " ") : "";

/** Whole days until a job closes. Negative once it has closed; null when there is no date. */
export const daysLeft = (deadline?: string | null, now = Date.now()) => {
  const time = deadline ? new Date(deadline).getTime() : NaN;
  return Number.isNaN(time) ? null : time < now ? -1 : Math.floor((time - now) / 86_400_000);
};
export const closingText = (days: number | null) => days === null ? "" : days < 0 ? "Closed" : days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`;
