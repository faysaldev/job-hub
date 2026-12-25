import { replyInsights } from "../Applications/application.insights";
import { getUsage } from "../Billing/billing.entitlements";
import mongoose, { ClientSession, Types } from "mongoose";
import Stripe from "stripe";
import { AppError } from "../../lib/errors";
import Company from "../Company/company.model";
import { companyForActor } from "../Company/company.access";
import Job from "../Jobs/job.model";
import jobService from "../Jobs/job.services";
import User from "../User/user.model";
import AuthSession from "../Auth/auth.session.model";
import Application from "../Applications/application.model";
import Interview from "../Interviews/interviews.model";
import BillingInvoice from "../Billing/billing.invoice.model";
import StripeEvent from "../Billing/billing.webhook.model";
import JobPromotion from "../Billing/billing.promotion.model";
import { processStripeEvent } from "../Billing/billing.webhook";
import { EventMessage } from "../Events/event.model";
import Review from "../Reviews/review.model";
import { notifyReviewDecision, refreshCompanyRating } from "../Reviews/review.services";
import Contact from "../Generals/contact.model";
import Audit from "./operations.audit.model";
import Report from "./operations.report.model";
import { notifyAdmins } from "./operations.notice";
import { namesOf } from "./operations.records";
import type { AdminAction } from "./operations.validation";

const id = (value: string) => new Types.ObjectId(value);
const companyJobs = (company: { _id: Types.ObjectId; userId: Types.ObjectId }) => ({
  $or: [{ companyId: company._id }, { author: company.userId }], isDeleted: { $ne: true },
});

/** Write only terse state transitions, not full user/job/payment documents. */
export const recordAudit = async (entry: {
  actorId: string; action: string; targetKind: string; targetId: string;
  before?: string; after?: string; reason?: string; requestId?: string;
}, session?: ClientSession) => {
  await Audit.create([{ ...entry, actorId: id(entry.actorId) }], session ? { session } : {});
};

async function transactional<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let value!: T;
    await session.withTransaction(async () => { value = await work(session); },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
    return value;
  } finally { await session.endSession(); }
}

/** Shared with legacy admin verification endpoint: same audit and transaction. */
export async function reviewCompanyVerification(companyId: string, actorId: string,
  decision: "verified" | "rejected", reason = "", requestId?: string) {
  if (decision === "rejected" && reason.trim().length < 5)
    throw new AppError("Provide a rejection reason", 400);
  return transactional(async session => {
    const company = await Company.findOne({ _id: id(companyId), "verification.status": "pending" }).session(session);
    if (!company) throw new AppError("Pending verification request not found", 409);
    const updated = await Company.findOneAndUpdate({ _id: company._id, "verification.status": "pending" }, {
      $set: { "verification.status": decision, "verification.reason": reason.trim(),
        "verification.reviewedAt": new Date(), "verification.reviewedBy": id(actorId) },
    }, { returnDocument: "after", runValidators: true, session });
    if (!updated) throw new AppError("Verification changed; refresh and retry", 409);
    await recordAudit({ actorId, action: "company.verification", targetKind: "company", targetId: companyId,
      before: "pending", after: decision, reason, requestId }, session);
    return { companyId, verification: updated.verification };
  });
}

export async function submitReport(actorId: string, body: {
  targetKind: "job"|"company"|"user"|"review"|"event-message"; targetId: string;
  category: "spam"|"fraud"|"harassment"|"misleading"|"other"; description: string;
}) {
  if (body.targetKind === "user" && body.targetId === actorId) throw new AppError("Cannot report your own account", 400);
  const exists = body.targetKind === "job" ? await Job.exists({ _id: id(body.targetId), isDeleted: { $ne: true } }) :
    body.targetKind === "company" ? await Company.exists({ _id: id(body.targetId) }) :
    body.targetKind === "review" ? await Review.exists({ _id: id(body.targetId), status: "published" }) :
      body.targetKind === "event-message" ? await EventMessage.exists({ _id: id(body.targetId), hiddenBy: { $exists: false } }) :
      await User.exists({ _id: id(body.targetId), isDeleted: { $ne: true } });
  if (!exists) throw new AppError("Reported item not found", 404);
  const previous = await Report.exists({ reporterId: id(actorId), targetKind: body.targetKind,
    targetId: id(body.targetId), status: { $in: ["open", "reviewing"] } });
  if (previous) throw new AppError("You already have a pending report for this item", 409);
  const record = await Report.create({ ...body, reporterId: id(actorId), targetId: id(body.targetId) });
  // One notice for each item and day, however many people report it.
  void namesOf([body]).then((names) => notifyAdmins(`New abuse report${names.size ? `: ${[...names.values()][0]}` : ""}`, "/admin/reports", `report:${body.targetId}:${new Date().toISOString().slice(0, 10)}`)).catch((error) => console.error("Report notice failed", error));
  return { _id: record._id, status: record.status };
}
/** Open reports about something end with the decision about it. */
const closeReports = async (targetKind: string, targetId: string, status: "resolved" | "dismissed", actorId: string, note: string, session: ClientSession) =>
  (await Report.updateMany({ targetKind, targetId: id(targetId), status: { $in: ["open", "reviewing"] } } as object, { $set: { status, resolutionNote: note, reviewerId: id(actorId), reviewedAt: new Date() } }, { session, runValidators: true })).modifiedCount;

const reached = (stage: string, from: string[]) => ({ $cond: [{ $or: [{ $in: ["$status", from] }, { $in: [stage, { $ifNull: ["$stageHistory.to", []] }] }] }, 1, 0] });
export async function recruiterAnalytics(actorId: string, window: unknown = 30) {
  const windowDays = Number(window) === 90 ? 90 : 30;
  const { company } = await companyForActor(actorId, "view");
  const jobQuery = companyJobs(company);
  const jobIds = await Job.distinct("_id", jobQuery);
  const filter = { job_id: { $in: jobIds }, isWithdrawn: { $ne: true } };
  const date = new Date(Date.now() - windowDays * 86_400_000), recent = { ...filter, createdAt: { $gte: date } };
  // Counted by how far each person got, also when the application has ended since.
  const steps = { applied: { $sum: 1 }, read: { $sum: { $cond: [{ $or: [{ $ne: ["$status", "applied"] }, { $gt: ["$viewedAt", null] }] }, 1, 0] } },
    interview: { $sum: reached("interview", ["interview"]) }, offer: { $sum: reached("offer", ["offer"]) }, hired: { $sum: { $cond: [{ $eq: ["$status", "hired"] }, 1, 0] } } };
  const [totalJobs, openJobs, applications, stages, applicationsPerDay, interviews,
    promotions, paidPromotions, far, perJob, replies, usage] = await Promise.all([
    Job.countDocuments(jobQuery), Job.countDocuments({ ...jobQuery, status: "published", isActive: true,
      applicationDeadline: { $gt: new Date() } }),
    Application.countDocuments(filter),
    Application.aggregate([{ $match: filter }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Application.aggregate([{ $match: recent },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }]),
    Interview.countDocuments({ job_id: { $in: jobIds }, status: "completed" }),
    JobPromotion.countDocuments({ companyId: company._id, status: "active", endsAt: { $gt: new Date() } }),
    JobPromotion.find({ companyId: company._id, source: "stripe", status: { $in: ["active", "reversed"] } }).select("priceCents status").lean(),
    Application.aggregate([{ $match: recent }, { $group: { _id: null, ...steps } }]),
    Application.aggregate([{ $match: recent }, { $group: { _id: "$job_id", ...steps } }, { $sort: { applied: -1, _id: -1 } }, { $limit: 10 },
      { $lookup: { from: "jobs", localField: "_id", foreignField: "_id", as: "job", pipeline: [{ $project: { title: 1, viewCount: 1 } }] } },
      { $project: { applied: 1, interview: 1, offer: 1, title: { $first: "$job.title" }, views: { $ifNull: [{ $first: "$job.viewCount" }, 0] } } }]),
    replyInsights([String(company._id)]), getUsage(company),
  ]);
  const { _id: _all, ...progress } = far[0] || { _id: null, applied: 0, read: 0, interview: 0, offer: 0, hired: 0 };
  return { companyId: company._id, generatedAt: new Date().toISOString(), windowDays,
    totals: { totalJobs, openJobs, applications, completedInterviews: interviews, activePromotions: promotions, paidPromotions: paidPromotions.length,
      paidPromotionCents: paidPromotions.reduce((sum, row) => sum + (row.status === "active" ? row.priceCents || 0 : 0), 0), creditBalance: usage.creditBalance },
    progress, jobs: perJob, usualReply: replies.get(String(company._id)) ?? null,
    funnel: stages.map((row: { _id: string; count: number }) => ({ stage: row._id, count: row.count })),
    applicationsPerDay: applicationsPerDay.map((row: { _id: string; count: number }) => ({ day: row._id, count: row.count })),
    caveat: "These figures count your sponsored jobs. They do not show how many views or applications came from sponsoring." };
}

export async function adminAction(actorId: string, action: AdminAction, requestId?: string) {
  if (action.action === "verify-company") return reviewCompanyVerification(action.companyId, actorId, action.decision, action.reason, requestId);
  if (action.action === "reconcile-invoice") {
    const invoice = await BillingInvoice.findById(id(action.invoiceId)).lean();
    if (!invoice) throw new AppError("Invoice not found", 404);
    if (!process.env.STRIPE_SECRET_KEY) throw new AppError("Stripe is unavailable", 503);
    const remote = await new Stripe(process.env.STRIPE_SECRET_KEY).invoices.retrieve(invoice.stripeInvoiceId);
    return { invoiceId: invoice._id, stripeId: invoice.stripeInvoiceId, recordedPaidCents: invoice.amountPaidCents,
      stripePaidCents: remote.amount_paid, stripeStatus: remote.status, currencyMatches: remote.currency === invoice.currency,
      matches: remote.status === "paid" && remote.amount_paid === invoice.amountPaidCents && remote.currency === invoice.currency,
      note: "Read-only comparison. Financial records are changed only by verified Stripe events." };
  }
  if (action.action === "retry-stripe-event") {
    const failed = await StripeEvent.findOne({ _id: action.eventId, status: "failed" });
    if (!failed) throw new AppError("Failed Stripe event not found", 404);
    if (!process.env.STRIPE_SECRET_KEY) throw new AppError("Stripe is unavailable", 503);
    const verified = await new Stripe(process.env.STRIPE_SECRET_KEY).events.retrieve(action.eventId);
    await processStripeEvent(verified);
    await recordAudit({ actorId, action: "stripe.retry", targetKind: "stripe-event", targetId: action.eventId, requestId });
    return { eventId: action.eventId, status: "processed" };
  }
  return transactional(async session => {
    const stamp = new Date();
    if (action.action === "moderate-job") {
      const old = await Job.findOne({ _id: id(action.jobId), isDeleted: { $ne: true } }).session(session);
      if (!old) throw new AppError("Job not found", 404);
      if (action.decision === "left") {
        if (!await closeReports("job", action.jobId, "dismissed", actorId, action.reason, session)) throw new AppError("This job has no open reports", 409);
        await recordAudit({ actorId, action: "job.moderation", targetKind: "job", targetId: action.jobId, before: "reported", after: "left online", reason: action.reason, requestId }, session);
        return { jobId: old._id, moderation: old.moderation, isActive: old.isActive };
      }
      if (action.decision === "blocked" && action.reason.trim().length < 5) throw new AppError("Explain why the job was blocked", 400);
      const active = action.decision === "restored" && (old.status === "published" || !old.status) &&
        !!old.applicationDeadline && old.applicationDeadline > stamp;
      const next = action.decision === "blocked" ? "blocked" : "clear";
      if (old.moderation?.status === next) throw new AppError("Moderation decision already applied", 409);
      const updated = await Job.findOneAndUpdate({ _id: old._id, isDeleted: { $ne: true },
        "moderation.status": action.decision === "blocked" ? { $ne: "blocked" } : "blocked" },
      { $set: { "moderation.status": next, "moderation.reason": action.reason,
        "moderation.reviewedAt": stamp, "moderation.reviewedBy": id(actorId), isActive: active } },
      { session, returnDocument: "after", runValidators: true });
      if (!updated) throw new AppError("Job changed; refresh and retry", 409);
      await recordAudit({ actorId, action: "job.moderation", targetKind: "job", targetId: action.jobId,
        before: old.moderation?.status || "clear", after: next, reason: action.reason, requestId }, session);
      if (next === "blocked") await closeReports("job", action.jobId, "resolved", actorId, action.reason, session);
      return { jobId: updated._id, moderation: updated.moderation, isActive: updated.isActive };
    }
    if (action.action === "user-access") {
      if (action.userId === actorId) throw new AppError("Cannot change your own access", 403);
      if (action.decision === "suspend" && action.reason.trim().length < 5) throw new AppError("Provide a suspension reason", 400);
      const target = await User.findOne({ _id: id(action.userId), role: { $ne: "admin" }, isDeleted: { $ne: true } }).session(session);
      if (!target) throw new AppError("User not found or protected", 404);
      const before = target.suspendedAt ? "suspended" : "active";
      const update = action.decision === "suspend" ? { $set: { suspendedAt: stamp, suspensionReason: action.reason,
        suspendedBy: id(actorId) } } : { $unset: { suspendedAt: "", suspensionReason: "", suspendedBy: "" } };
      await User.updateOne({ _id: target._id, role: { $ne: "admin" } }, update, { session });
      if (action.decision === "suspend") await AuthSession.updateMany({ userId: target._id, revokedAt: { $exists: false } },
        { $set: { revokedAt: stamp } }, { session });
      await jobService.setOwnerUnavailable(action.userId, action.decision === "suspend", session);
      await recordAudit({ actorId, action: "user.access", targetKind: "user", targetId: action.userId,
        before, after: action.decision === "suspend" ? "suspended" : "active", reason: action.reason, requestId }, session);
      if (action.decision === "suspend") await closeReports("user", action.userId, "resolved", actorId, action.reason, session);
      return { userId: target._id, status: action.decision === "suspend" ? "suspended" : "active" };
    }
    if (action.action === "review-report") {
      const before = await Report.findOne({ _id: id(action.reportId), status: { $in: ["open", "reviewing"] } }).session(session);
      if (!before) throw new AppError("Open report not found", 409);
      const next = await Report.findOneAndUpdate({ _id: before._id, status: before.status },
        { $set: { status: action.decision, resolutionNote: action.reason, reviewerId: id(actorId), reviewedAt: stamp } },
        { returnDocument: "after", runValidators: true, session });
      if (!next) throw new AppError("Report changed; refresh and retry", 409);
      // Others may have reported the same thing: one decision answers them all.
      await Report.updateMany({ targetKind: before.targetKind, targetId: before.targetId, status: { $in: ["open", "reviewing"] } }, { $set: { status: action.decision, resolutionNote: action.reason, reviewerId: id(actorId), reviewedAt: stamp } }, { session, runValidators: true });
      await recordAudit({ actorId, action: "report.review", targetKind: "report", targetId: action.reportId,
        before: before.status, after: action.decision, reason: action.reason, requestId }, session);
      return { reportId: next._id, status: next.status };
    }
    if (action.action === "moderate-review") {
      const review = await Review.findById(id(action.reviewId)).session(session);
      if (!review) throw new AppError("Review not found", 404);
      if (action.decision !== "published" && action.reason.trim().length < 5) throw new AppError("Explain the decision", 400);
      if (action.decision === "remove-reply" ? !review.reply : action.decision === "closed" ? review.moderation?.closed : review.status === action.decision && !(review.moderation?.closed && action.decision === "rejected"))
        throw new AppError("This decision was already applied; refresh and retry", 409);
      const before = action.decision === "remove-reply" ? "reply" : review.status;
      // Matching on the update time: an author's edit made meanwhile must be read before it is published.
      const next = await Review.findOneAndUpdate({ _id: review._id, updatedAt: review.updatedAt }, action.decision === "remove-reply" ?
        { $unset: { reply: "" } } : { $set: { status: action.decision === "published" ? "published" : "rejected", moderation: { reason: action.reason, reviewedBy: id(actorId), reviewedAt: stamp, ...(action.decision === "closed" ? { closed: true } : {}) },
          ...(action.decision === "published" ? { publishedAt: stamp } : {}) }, ...(action.decision === "published" ? {} : { $unset: { publishedAt: "" } }) },
        { returnDocument: "after", runValidators: true, session });
      if (!next) throw new AppError("Review changed; refresh and retry", 409);
      await refreshCompanyRating(review.companyId, session);
      await recordAudit({ actorId, action: "review.moderation", targetKind: "review", targetId: action.reviewId, before, after: action.decision,
        reason: action.reason, requestId }, session);
      if (action.decision === "rejected" || action.decision === "closed") await closeReports("review", action.reviewId, "resolved", actorId, action.reason, session);
      return { reviewId: next._id, status: next.status };
    }
    if (action.action === "support") {
      const previous = await Contact.findById(id(action.contactId)).session(session);
      if (!previous) throw new AppError("Support request not found", 404);
      const result = await Contact.findByIdAndUpdate(previous._id, { $set: {
        status: action.decision, resolutionNote: action.reason, reviewedBy: id(actorId), reviewedAt: stamp,
      } }, { returnDocument: "after", runValidators: true, session });
      await recordAudit({ actorId, action: "support.status", targetKind: "contact", targetId: action.contactId,
        before: previous.status || "open", after: action.decision, reason: action.reason, requestId }, session);
      return { contactId: result?._id, status: result?.status };
    }
    throw new AppError("Unknown administration action", 400);
  }).then(async result => {
    if (["moderate-job", "user-access"].includes(action.action)) await jobService.clearJobCache();
    if (action.action === "moderate-review" && action.decision !== "remove-reply") await notifyReviewDecision(action.reviewId, action.decision, action.reason);
    if (action.action === "user-access" && action.decision === "suspend") {
      // Revoke active sockets immediately across instances when the Redis adapter is enabled.
      // The packet middleware independently checks revoked tokens on every event.
      try {
        const { getIO } = await import("../../config/realtime");
        getIO()?.in(`user:${action.userId}`).disconnectSockets(true);
      } catch { /* DB session revocation remains authoritative. */ }
    }
    return result;
  });
}
