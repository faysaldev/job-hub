import mongoose from "mongoose";
import Company from "../Company/company.model";
import CompanyMember from "../Company/company.member.model";
import Job from "../Jobs/job.model";
import { jobOwnerFilter, publicJobFilter, quotaJobFilter } from "../Jobs/job.lifecycle";
import { AppError } from "../../lib/errors";
import BillingAccount from "./billing.account.model";
import CreditGrant from "./billing.credit.model";
import BillingPlan from "./billing.plan.model";
import { TestAttempt } from "../SkillTests/skill-test.model";
import { EventBooth } from "../Events/event.model";
import TalentOffer from "../Talent/talent.model";
import { EXTRA_LIMITS, PlanLimits } from "./billing.plan.model";

const FREE_EXTRAS = { suggestedCandidates: 5, skillTests: 5, talentOffers: 3, eventBooths: 1 };
const PAID_EXTRAS = { suggestedCandidates: 50, skillTests: 100, talentOffers: 50, eventBooths: 5 };
const UNLIMITED = 100_000;
export type FullLimits = Required<PlanLimits>;
/** A plan sold before a limit existed keeps working: paid plans get a generous amount, the free plan the free one. */
export const withDefaults = (limits: PlanLimits, paid: boolean): FullLimits => {
  const set = Object.fromEntries(Object.entries(limits).filter(([, value]) => typeof value === "number")) as unknown as PlanLimits;
  // A plan with unlimited jobs, such as a custom contract, is not held back by the newer limits either.
  const extras = set.activeJobs >= UNLIMITED ? Object.fromEntries(EXTRA_LIMITS.map((name) => [name, UNLIMITED])) as typeof PAID_EXTRAS : paid ? PAID_EXTRAS : FREE_EXTRAS;
  return { ...extras, ...set };
};
export const FREE_LIMITS: FullLimits = Object.freeze({ activeJobs: 1, teamSeats: 1, monthlyCredits: 0, ...FREE_EXTRAS });
export const freeEntitlement = () => ({ key: "free", version: 1, name: "Free", limits: FREE_LIMITS, priceCents: 0, currency: "usd" as const });
/** Stripe finalizes and collects a renewal about an hour after the old period ends, and its webhook
 * can be late. Keep the plan meanwhile, but only for a subscription Stripe still reports as active,
 * that is set to renew, and whose last payment was not taken back. */
const RENEWAL_GRACE_MS = 24 * 60 * 60_000;
export const currentEntitlement = async (companyId: string) => {
  const account = await BillingAccount.findOne({ companyId }).lean();
  const valid = !!account?.snapshot && !!account?.paidThrough && ["active", "past_due"].includes(account.stripeStatus || "") &&
    account.paidThrough.getTime() + (account.stripeStatus === "active" && !account.cancelAtPeriodEnd && !account.paymentReversed ?
      RENEWAL_GRACE_MS : 0) > Date.now();
  const publishedFree = valid ? null : await BillingPlan.findOne({ key: "free", isCurrent: true, published: true }).lean();
  const free = publishedFree ? { key: "free", version: publishedFree.version, name: publishedFree.name,
    priceCents: 0, currency: "usd" as const, limits: publishedFree.limits } : freeEntitlement();
  const plan = valid ? account!.snapshot! : free;
  return { entitlement: { ...plan, limits: withDefaults(plan.limits, valid) }, account, paid: valid };
};
/** Kept for existing billing call sites. Same predicate as the job service. */
export const activeJobFilter = quotaJobFilter;
export const getUsage = async (company: { _id: any; userId: any }) => {
  const now = new Date();
  const owner = jobOwnerFilter(company);
  const month = { companyId: company._id, createdAt: { $gte: startOfMonth(now) } };
  const [activeJobs, openJobs, scheduledJobs, publishedJobs, seats, creditRows, skillTests, talentOffers, eventBooths] = await Promise.all([
    Job.countDocuments(quotaJobFilter(company, now)),
    Job.countDocuments({ ...owner, ...publicJobFilter(now) }),
    Job.countDocuments({ ...owner, status: "scheduled", isDeleted: { $ne: true },
      "moderation.status": { $ne: "blocked" }, applicationDeadline: { $gt: now }, publishAt: { $gt: now } }),
    Job.countDocuments({ ...owner, status: { $in: ["published", null] }, isDeleted: { $ne: true } }),
    CompanyMember.countDocuments({ companyId: company._id, $or: [{ status: "active" }, { status: "invited", expiresAt: { $gt: now } }] }),
    CreditGrant.aggregate([{ $match: { companyId: new mongoose.Types.ObjectId(String(company._id)), expiresAt: { $gt: now }, remaining: { $gt: 0 } } },
      { $group: { _id: null, balance: { $sum: "$remaining" } } }]),
    TestAttempt.countDocuments(month), TalentOffer.countDocuments(month), EventBooth.countDocuments(month),
  ]);
  return { activeJobs, openJobs, scheduledJobs, publishedJobs, teamSeats: seats + 1, creditBalance: creditRows[0]?.balance || 0,
    /** Used since the first of the month. */ skillTests, talentOffers, eventBooths };
};
/** Serialize quota decisions on company row. Requires MongoDB replica set. */
export const withCompanyQuotaLock = async <T>(companyId: string, callback: (session: mongoose.ClientSession) => Promise<T>): Promise<T> => {
  const session = await mongoose.startSession();
  try {
    let output!: T;
    await session.withTransaction(async () => {
      const locked = await Company.findByIdAndUpdate(companyId, { $inc: { billingQuotaRevision: 1 } }, { session, returnDocument: "after" });
      if (!locked) throw new AppError("Company not found", 404);
      output = await callback(session);
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
    return output;
  } finally { await session.endSession(); }
};
export const requireJobSlot = async (company: { _id: any; userId: any }, session: mongoose.ClientSession) => {
  const { entitlement } = await currentEntitlement(String(company._id));
  const count = await Job.countDocuments(quotaJobFilter(company)).session(session);
  if (count >= entitlement.limits.activeJobs)
    throw new AppError(`Job capacity reached (${count}/${entitlement.limits.activeJobs}, published plus scheduled). Close a listing or upgrade to publish another. Existing listings are preserved.`, 403,
      true, [{ field: "status", message: `Your plan permits ${entitlement.limits.activeJobs} concurrent published/scheduled jobs (${count} reserved).` }]);
};
/** Monthly amounts start again on the first, UTC. */
export const startOfMonth = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
const ALLOWANCES = { skillTests: "skill tests", talentOffers: "offers to talk", eventBooths: "event booths" } as const;
/** Call inside withCompanyQuotaLock with this month's count, so two requests cannot both take the last one. */
export const requireMonthlyAllowance = async (companyId: string, kind: keyof typeof ALLOWANCES, used: number) => {
  const { entitlement } = await currentEntitlement(companyId);
  const limit = entitlement.limits[kind];
  if (used >= limit) throw new AppError(`Your ${entitlement.name} plan includes ${limit} ${ALLOWANCES[kind]} a month, and all are used. ` +
    "Choose a larger plan in Billing, or wait for next month.", 403);
};
export const requireTeamSeat = async (companyId: string, session: mongoose.ClientSession) => {
  const { entitlement } = await currentEntitlement(companyId);
  const occupied = await CompanyMember.countDocuments({ companyId, $or: [{ status: "active" }, { status: "invited", expiresAt: { $gt: new Date() } }] }).session(session);
  if (occupied + 1 >= entitlement.limits.teamSeats) throw new AppError(`Team seat limit reached (${occupied + 1}/${entitlement.limits.teamSeats}). Choose a plan with more seats in Billing or remove an invitation.`, 403);
};
