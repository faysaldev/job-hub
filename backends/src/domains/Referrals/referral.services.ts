import CompanyMember from "../Company/company.member.model";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import Application from "../Applications/application.model";
import { companyForActor } from "../Company/company.access";
import Job from "../Jobs/job.model";
import { jobOwnerFilter, publicJobFilter } from "../Jobs/job.lifecycle";
import { createNotification } from "../Notifications/notifications.service";
import User from "../User/user.model";
import ReferralLink from "./referral.model";

export const REFERRAL_CODE = /^[A-Za-z0-9_-]{10,20}$/;
export const createLink = async (userId: string, jobId: string) => {
  const job = await Job.exists({ _id: assertId(jobId, "job ID"), ...publicJobFilter() });
  if (!job) throw new AppError("This job is not open", 404);
  const link = await ReferralLink.findOneAndUpdate({ jobId, referrerId: userId }, { $setOnInsert: { code: randomBytes(9).toString("base64url"), clicks: 0 } },
    { upsert: true, returnDocument: "after" }).lean();
  return { code: link!.code };
};
export const recordVisit = async (code: string, jobId: string, visitorId?: string) => {
  if (!REFERRAL_CODE.test(code)) return { valid: false };
  const filter = { code, jobId: assertId(jobId, "job ID") };
  const link = await ReferralLink.findOne(filter).select("referrerId").lean();
  if (!link || String(link.referrerId) === visitorId) return { valid: false };
  await ReferralLink.updateOne(filter, { $inc: { clicks: 1 } }, { timestamps: false });
  return { valid: true };
};
/** The link behind an application, if it is a real one for this job and not the applicant's own. */
export const referralFor = async (code: string | undefined, jobId: string, applicantId: string) => {
  if (!code || !REFERRAL_CODE.test(code)) return undefined;
  const link = await ReferralLink.findOne({ code, jobId }).select("referrerId").lean();
  if (!link || String(link.referrerId) === applicantId) return undefined;
  if (!(await User.exists({ _id: link.referrerId, isDeleted: { $ne: true }, suspendedAt: { $exists: false } }))) return undefined;
  return { linkId: link._id, referrerId: link.referrerId };
};
/** Tells the referrer that something happened, never who it happened to. */
export const notifyReferrer = async (applicationId: Types.ObjectId, event: "applied" | "hired") => {
  try {
    const application = await Application.findById(applicationId).select("+referral job_id").lean();
    const referrer = application?.referral?.referrerId;
    const job = referrer && await Job.findById(application.job_id).select("title author").lean();
    if (!referrer || !job) return;
    const title = event === "applied" ? `Someone applied to ${job.title} through your link` : `Someone you referred was hired: ${job.title}`;
    await createNotification({ title, link: "/referrals", sender: job.author, receiver: referrer, dedupeKey: `referral:${applicationId}:${event}`,
      ...(event === "hired" ? { email: { body: `Someone who applied through your link was hired for "${job.title}". Thank you for referring them.` } } : {}) });
  } catch (error) { console.error("Referral notice failed", error); }
};

const IN_PROGRESS = ["under_review", "shortlisted", "interview", "offer"];
const outcomes = (match: Record<string, unknown>, key: string) => Application.aggregate<{ _id: Types.ObjectId; applied: number; inProgress: number; hired: number; closed: number }>([
  { $match: match }, { $group: { _id: key, applied: { $sum: 1 },
    hired: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "hired"] }, { $ne: ["$isWithdrawn", true] }] }, 1, 0] } },
    inProgress: { $sum: { $cond: [{ $and: [{ $in: ["$status", IN_PROGRESS] }, { $ne: ["$isWithdrawn", true] }] }, 1, 0] } },
    closed: { $sum: { $cond: [{ $or: [{ $eq: ["$status", "rejected"] }, { $eq: ["$isWithdrawn", true] }] }, 1, 0] } } } }]);
const none = { applied: 0, inProgress: 0, hired: 0, closed: 0 };

/** Numbers only: the referrer never learns which person is at which stage. */
export const myReferrals = async (userId: string) => {
  const links = await ReferralLink.find({ referrerId: userId }).sort({ createdAt: -1 }).limit(200)
    .populate({ path: "jobId", select: "title status isDeleted applicationDeadline author companyId", populate: { path: "company", select: "companyName" } }).lean();
  const counts = new Map((await outcomes({ "referral.referrerId": new Types.ObjectId(userId) }, "$referral.linkId")).map(({ _id, ...row }) => [String(_id), row]));
  const open = new Set((await Job.distinct("_id", { _id: { $in: links.flatMap((link) => link.jobId ? [(link.jobId as unknown as { _id: Types.ObjectId })._id] : []) }, ...publicJobFilter() })).map(String));
  return links.map((link) => {
    const job = link.jobId as unknown as { _id: Types.ObjectId; title?: string; company?: { companyName?: string } } | null;
    return { code: link.code, clicks: link.clicks, createdAt: link.createdAt, ...(counts.get(String(link._id)) || none),
      job: job ? { _id: job._id, title: job.title, companyName: job.company?.companyName, open: open.has(String(job._id)) } : null };
  });
};
/** For the hiring team: which links bring applicants and hires. */
export const companyReferrals = async (actorId: string) => {
  const { company } = await companyForActor(actorId, "applications");
  const jobs = await Job.distinct("_id", jobOwnerFilter(company));
  const links = await ReferralLink.find({ jobId: { $in: jobs } }).sort({ clicks: -1, createdAt: -1 }).limit(300).populate("referrerId", "name image isDeleted").populate("jobId", "title").lean();
  const counts = new Map((await outcomes({ job_id: { $in: jobs }, "referral.linkId": { $exists: true } }, "$referral.linkId")).map(({ _id, ...row }) => [String(_id), row]));
  const team = new Set([company.userId, ...await CompanyMember.distinct("userId", { companyId: company._id, status: "active" })].map(String));
  const rows = links.map((link) => {
    const person = link.referrerId as unknown as { _id: Types.ObjectId; name?: string; image?: string; isDeleted?: boolean } | null;
    return { _id: link._id, referrer: person && !person.isDeleted ? person.name || "JobHub member" : "Former member", ...(person && !person.isDeleted ? { image: person.image, team: team.has(String(person._id)) } : {}), clicks: link.clicks, ...(counts.get(String(link._id)) || none),
      job: { _id: (link.jobId as unknown as { _id: Types.ObjectId } | null)?._id, title: (link.jobId as unknown as { title?: string } | null)?.title || "Removed job" } };
  }).sort((a, b) => b.hired - a.hired || b.applied - a.applied || b.clicks - a.clicks);
  const total = (key: "clicks" | "applied" | "hired") => rows.reduce((sum, row) => sum + row[key], 0);
  return { totals: { clicks: total("clicks"), applied: total("applied"), hired: total("hired") }, referrals: rows };
};
