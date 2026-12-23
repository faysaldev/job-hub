import type { Types } from "mongoose";
import Company from "../Company/company.model";
import Job from "../Jobs/job.model";
import Application from "./application.model";

const WINDOW_DAYS = 180;
/** Below this a "usual" time would describe one or two people, not a habit. */
const MINIMUM_REPLIES = 5;
/** Younger applications may still get an answer, so they do not count against the employer yet. */
const SETTLED_DAYS = 14;
const HOUR = 3600_000;
export type ReplyInsight = { medianHours: number; replyPercent: number | null; replies: number } | null;
type Row = { job_id: Types.ObjectId; applicant: Types.ObjectId; createdAt: Date; isWithdrawn?: boolean;
  stageHistory?: { to: string; actorId?: Types.ObjectId; at?: Date }[] };

/** The employer's first move on an application. The candidate applying, withdrawing or declining is not one. */
export const firstReplyAt = (row: Pick<Row, "applicant" | "createdAt" | "stageHistory">) => {
  const times = (row.stageHistory || []).filter((step) => step.at && !["applied", "withdrawn"].includes(step.to) &&
    String(step.actorId) !== String(row.applicant) && step.at.getTime() >= row.createdAt.getTime()).map((step) => step.at!.getTime());
  return times.length ? Math.min(...times) : null;
};
export const summarizeReplies = (rows: Row[], now = Date.now()): ReplyInsight => {
  const waits = rows.flatMap((row) => { const at = firstReplyAt(row); return at === null ? [] : [at - row.createdAt.getTime()]; }).sort((a, b) => a - b);
  if (waits.length < MINIMUM_REPLIES) return null;
  const middle = Math.floor(waits.length / 2);
  const median = waits.length % 2 ? waits[middle] : (waits[middle - 1] + waits[middle]) / 2;
  const settled = rows.filter((row) => firstReplyAt(row) !== null || (!row.isWithdrawn && now - row.createdAt.getTime() > SETTLED_DAYS * 24 * HOUR));
  return { medianHours: Math.max(1, Math.round(median / HOUR)), replies: waits.length,
    replyPercent: Math.round((waits.length / settled.length) * 100) };
};

/** How soon each company usually answers an application, from the last six months. */
export const replyInsights = async (companyIds: string[]): Promise<Map<string, ReplyInsight>> => {
  const companies = await Company.find({ _id: { $in: companyIds } }).select("userId").lean();
  const jobs = await Job.find({ $or: [{ companyId: { $in: companies.map((row) => row._id) } },
    { companyId: { $exists: false }, author: { $in: companies.map((row) => row.userId) } }] }).select("companyId author").lean();
  const byOwner = new Map(companies.map((row) => [String(row.userId), String(row._id)]));
  const companyOf = new Map(jobs.map((job) => [String(job._id), job.companyId ? String(job.companyId) : byOwner.get(String(job.author))!]));
  const rows = await Application.find({ job_id: { $in: jobs.map((job) => job._id) }, createdAt: { $gte: new Date(Date.now() - WINDOW_DAYS * 24 * HOUR) } })
    .select("job_id applicant createdAt isWithdrawn stageHistory.to stageHistory.actorId stageHistory.at").sort({ createdAt: -1 }).limit(5000).lean() as unknown as Row[];
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const id = companyOf.get(String(row.job_id))!;
    groups.set(id, [...(groups.get(id) || []), row]);
  }
  return new Map(companies.map((row) => [String(row._id), summarizeReplies(groups.get(String(row._id)) || [])]));
};
