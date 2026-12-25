import { escapeRegex } from "../../lib/query";
import Job, { IJob } from "./job.model";
import { YEARLY_PAY_FACTORS } from "./job.lifecycle";

/** Fewer jobs, or jobs from only one or two employers, describe those employers rather than the market. */
export const MINIMUM_JOBS = 5;
const MINIMUM_COMPANIES = 3;
const YEAR = 365 * 86400_000;
type Query = { q?: string; category?: string; subcategory?: string; experienceLevel?: IJob["experienceLevel"]; country?: string; currency?: string };
type Pay = { yearly: number; company: string; level?: string; place?: string };

const percentile = (sorted: number[], share: number) => {
  const position = (sorted.length - 1) * share, below = Math.floor(position);
  return Math.round(sorted[below] + ((sorted[below + 1] ?? sorted[below]) - sorted[below]) * (position - below));
};
/** Null when there is too little to say something useful. */
const summary = (rows: Pay[]) => {
  if (rows.length < MINIMUM_JOBS || new Set(rows.map((row) => row.company)).size < MINIMUM_COMPANIES) return null;
  const sorted = rows.map((row) => row.yearly).sort((a, b) => a - b);
  return { jobs: rows.length, low: percentile(sorted, 0.25), median: percentile(sorted, 0.5), high: percentile(sorted, 0.75) };
};

/** Pay advertised on this site in the last 12 months, as yearly full-time amounts. One currency at a time:
 * there are no exchange rates here, and converting old listings at today's rate would mislead. */
export const salaryInsights = async ({ q, category, subcategory, experienceLevel, country, currency }: Query) => {
  const since = { $gte: new Date(Date.now() - YEAR) };
  const jobs = await Job.find({ isDeleted: { $ne: true }, "moderation.status": { $ne: "blocked" }, ownerUnavailable: { $ne: true },
    status: { $in: ["published", "closed", null] }, $or: [{ publishedAt: since }, { publishedAt: null, createdAt: since }], salaryMax: { $gt: 0 },
    ...(q ? { title: new RegExp(escapeRegex(q), "i") } : {}), ...(category ? { category } : {}), ...(subcategory ? { subcategory } : {}),
    ...(experienceLevel ? { experienceLevel } : {}), ...(country ? { country } : {}) })
    .select("salaryMin salaryMax salaryPeriod salaryCurrency experienceLevel companyId author locationType location")
    .sort({ publishedAt: -1, _id: -1 }).limit(5000).lean<IJob[]>();
  const byCurrency = new Map<string, Pay[]>();
  for (const job of jobs) {
    const code = job.salaryCurrency || "USD", factor = YEARLY_PAY_FACTORS[job.salaryPeriod || "yearly"] || 1;
    const middle = job.salaryMin > 0 ? (job.salaryMin + job.salaryMax) / 2 : job.salaryMax;
    byCurrency.set(code, [...(byCurrency.get(code) || []), { yearly: middle * factor, company: String(job.companyId || job.author), level: job.experienceLevel,
      place: job.locationType === "remote" ? "Remote" : job.location?.split(",")[0].trim() }]);
  }
  const currencies = [...byCurrency].map(([code, rows]) => ({ code, jobs: rows.length })).sort((a, b) => b.jobs - a.jobs);
  const chosen = currency || currencies[0]?.code || "USD";
  const rows = byCurrency.get(chosen) || [];
  const overall = summary(rows);
  const places = [...new Set(rows.flatMap((row) => row.place || []))].flatMap((place) => {
    const result = summary(rows.filter((row) => row.place === place));
    return result ? [{ place, ...result }] : [];
  }).sort((a, b) => b.median - a.median).slice(0, 6);
  return { currency: chosen, currencies, minimumJobs: MINIMUM_JOBS, overall, places,
    levels: overall ? ["entry", "junior", "mid", "senior", "lead"].flatMap((level) => {
      const result = summary(rows.filter((row) => row.level === level));
      return result ? [{ level, ...result }] : [];
    }) : [] };
};
