import type { QueryFilter, Types } from "mongoose";
import type { IJob } from "./job.model";

/** Shared, time-aware job policy. Keep every public query and billing slot check aligned. */
export type JobLifecycleStatus = "draft" | "scheduled" | "published" | "closed";
export type CompanyJobOwner = { _id: Types.ObjectId; userId: Types.ObjectId };

export const jobOwnerFilter = (company: CompanyJobOwner) => ({
  $or: [{ companyId: company._id }, { author: company.userId }],
});

/** A public job is published, not moderated, not archived, active, unexpired
 * and owned by an account in good standing.
 * Older jobs with no status are treated as published only while isActive=true. */
export const publicJobFilter = (now: Date = new Date()) => ({
  isDeleted: { $ne: true },
  "moderation.status": { $ne: "blocked" },
  status: { $in: ["published", null] },
  isActive: true,
  // Set while the company owner is suspended or deleted.
  ownerUnavailable: { $ne: true },
  applicationDeadline: { $gt: now },
} as const);

/** Both live and scheduled jobs reserve a plan slot. Drafts/closed/expired,
 * blocked and archived jobs never consume quota. */
export const quotaJobFilter = (company: CompanyJobOwner, now: Date = new Date()): QueryFilter<IJob> => ({
  ...jobOwnerFilter(company),
  isDeleted: { $ne: true },
  "moderation.status": { $ne: "blocked" },
  applicationDeadline: { $gt: now },
  $and: [{ $or: [
    { status: "scheduled" },
    { status: "published", isActive: true },
    { status: null, isActive: true },
  ] }],
});

/** Yearly pay for one unit of each period, assuming full-time hours (40 h x 52 weeks). */
export const YEARLY_PAY_FACTORS: Readonly<Record<string, number>> = Object.freeze({
  hourly: 2080, daily: 260, weekly: 52, monthly: 12, yearly: 1,
});
/** Match a job's pay range against a yearly range, whatever period the job is advertised in. */
export const yearlySalaryFilter = (min?: number, max?: number) => ({
  $or: Object.entries(YEARLY_PAY_FACTORS).map(([period, factor]) => ({
    salaryPeriod: period === "yearly" ? { $in: [period, null] } : period,
    ...(min !== undefined ? { salaryMax: { $gte: min / factor } } : {}),
    ...(max !== undefined && Number.isFinite(max) ? { salaryMin: { $lte: max / factor } } : {}),
  })),
});
/** Listings are ordered by when they went live, not by when the draft was started. */
export const postedAtField = { postedAt: { $ifNull: ["$publishedAt", "$createdAt"] } };

/** Whether a record reserves a slot (used for transitions under the company lock). */
export const reservesJobSlot = (job: Record<string, any>, now: Date = new Date()) =>
  job.isDeleted !== true && job.moderation?.status !== "blocked" &&
  !!job.applicationDeadline && new Date(job.applicationDeadline).getTime() > now.getTime() &&
  (job.status === "scheduled" ||
    ((job.status === "published" || job.status == null) && job.isActive === true));
