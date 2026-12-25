import { Types } from "mongoose";
import { companyForActor } from "../Company/company.access";
import { getUsage, currentEntitlement } from "../Billing/billing.entitlements";
import { jobOwnerFilter, publicJobFilter, YEARLY_PAY_FACTORS } from "../Jobs/job.lifecycle";
import Application from "../Applications/application.model";
import InterviewInvite from "../Interviews/interview.invite.model";
import Interview from "../Interviews/interviews.model";
import Job from "../Jobs/job.model";
import { applicationMatches } from "../Matching/match.services";
import Message from "../Messages/message.model";
import SavedJob from "../SavedJobs/savedjob.model";
import Seeker, { ISeeker } from "../Seeker/seeker.model";
import { TestAttempt } from "../SkillTests/skill-test.model";
import TalentOffer from "../Talent/talent.model";
import User from "../User/user.model";
import { profileStrength } from "../Seeker/profile-strength";

const DAY = 86400_000;
type Match = Record<string, unknown>;
const live = { isWithdrawn: { $ne: true } };

/** Older interviews have no exact start; those count until the end of their day. */
const upcoming = (now: Date): Match => ({ status: "scheduled", $or: [
  { endAt: { $gte: now } }, { endAt: { $exists: false }, startAt: { $gte: now } },
  { endAt: { $exists: false }, startAt: { $exists: false }, date: { $gte: new Date(now.getTime() - DAY) } }] });
/** The numbers in a candidate's side menu: what is still open. */
export const seekerMenuCounts = async (userId: string) => {
  const now = new Date(), me = new Types.ObjectId(userId);
  const [applications, interviews, messages, offers] = await Promise.all([
    Application.countDocuments({ applicant: me, ...live, status: { $ne: "rejected" } }), Interview.countDocuments({ interviewee: me, ...upcoming(now) }),
    unreadMessages(userId), TalentOffer.countDocuments({ userId: me, status: "sent", expiresAt: { $gt: now } })]);
  return { applications, interviews, messages, offers };
};
/** The same for a hiring team: who still waits for a first look, talks ahead and messages. */
export const recruiterMenuCounts = async (userId: string) => {
  const workspace = await companyForActor(userId, "view").catch(() => null);
  if (!workspace) return undefined;
  const { company, teamRole } = workspace, sees = teamRole !== "interviewer";
  const jobIds = await Job.distinct("_id", { ...jobOwnerFilter(company), isDeleted: { $ne: true } }), received = { job_id: { $in: jobIds } };
  const [applicants, interviews, messages, { entitlement }] = await Promise.all([
    sees ? Application.countDocuments({ ...received, ...live, status: "applied" }) : 0,
    Interview.countDocuments({ ...received, ...(sees ? {} : { interviewer: new Types.ObjectId(userId) }), ...upcoming(new Date()) }), unreadMessages(userId), currentEntitlement(String(company._id))]);
  return { applicants, interviews, messages, company: { name: company.companyName, logo: company.companyLogo, plan: entitlement.name } };
};
const unreadMessages = (userId: string) => Message.countDocuments({ receiverId: userId, isRead: false });
const stages = async (match: Match) =>
  (await Application.aggregate<{ _id: string; count: number }>([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }]))
    .map(({ _id, count }) => ({ stage: _id, count }));

/** One row for each period, also the empty ones, oldest first. `day` is the first day (UTC) of the period. */
const overTime = async (match: Match, now: Date, periods: number, days: number) => {
  const end = Math.floor(now.getTime() / DAY + 1) * DAY, start = end - periods * days * DAY;
  const rows = await Application.aggregate<{ _id: number; count: number }>([
    { $match: { ...match, createdAt: { $gte: new Date(start) } } },
    { $group: { _id: { $floor: { $divide: [{ $subtract: ["$createdAt", new Date(start)] }, days * DAY] } }, count: { $sum: 1 } } }]);
  const counts = new Map(rows.map((row) => [row._id, row.count]));
  return Array.from({ length: periods }, (_, index) => ({ day: new Date(start + index * days * DAY).toISOString().slice(0, 10), count: counts.get(index) || 0 }));
};

const profileGaps = (seeker: Partial<ISeeker> | null, image?: string | null) => {
  const checks: Array<[string, unknown]> = [["headline", seeker?.designation], ["skills", seeker?.skills?.length], ["experience", seeker?.workExperiences?.length],
    ["resume", seeker?.resume?.resumeLink], ["about", seeker?.aboutMe], ["projects", seeker?.recentProjects?.length], ["education", seeker?.educations?.length],
    ["photo", image], ["location", seeker?.userLocation]];
  return checks.filter(([, value]) => !value).map(([name]) => name);
};

export const getSeekerDashboardStats = async (userId: string) => {
  const now = new Date(), me = new Types.ObjectId(userId), mine = { applicant: me, ...live };
  const withCompany = { path: "job_id", select: "title company author companyId", populate: { path: "company", select: "companyName companyLogo" } };
  const [seeker, account, byStage, perWeek, thisWeek, interviewCount, interviews, interviewTimes, jobOffers, talkOffers, tests, messages, latest, saved, applied] = await Promise.all([
    Seeker.findOne({ userId }).lean(), User.findById(userId).select("image").lean(),
    stages(mine), overTime(mine, now, 8, 7),
    Application.countDocuments({ ...mine, createdAt: { $gte: new Date(now.getTime() - 7 * DAY) } }),
    Interview.countDocuments({ interviewee: me, ...upcoming(now) }),
    Interview.find({ interviewee: me, ...upcoming(now) }).sort({ startAt: 1, date: 1 }).limit(3).select("application_id job_id interviewer date start_time timeZone startAt endAt type meet_link")
      .populate("interviewer", "name").populate(withCompany).lean(),
    InterviewInvite.find({ interviewee: me, status: "open", expiresAt: { $gt: now } }).sort({ expiresAt: 1 }).select("application_id expiresAt job_id companyId").populate("job_id", "title").populate("companyId", "companyName").lean(),
    Application.find({ ...mine, status: "offer", "offer.status": "sent", "offer.expiresAt": { $gt: now } }).sort({ "offer.expiresAt": 1 }).select("offer.expiresAt job_id").populate(withCompany).lean(),
    TalentOffer.find({ userId: me, status: "sent", expiresAt: { $gt: now } }).sort({ expiresAt: 1 }).select("expiresAt companyId").populate("companyId", "companyName").lean(),
    TestAttempt.find({ userId: me, status: "invited", $or: [{ expiresAt: { $gt: now } }, { expiresAt: { $exists: false } }] }).sort({ expiresAt: 1 }).select("title expiresAt companyId").populate("companyId", "companyName").lean(),
    unreadMessages(userId),
    Application.find(mine).sort({ updatedAt: -1 }).limit(12).select("job_id status viewedAt createdAt updatedAt offer.status offer.expiresAt").populate(withCompany).lean(),
    SavedJob.distinct("jobId", { userId }), Application.distinct("job_id", mine),
  ]);
  // The ones that are still open come first.
  const recent = [...latest.filter((row) => row.status !== "rejected"), ...latest.filter((row) => row.status === "rejected")].slice(0, 3);
  const [closing, meetings] = await Promise.all([
    Job.find({ $and: [publicJobFilter(now), { _id: { $in: saved, $nin: applied }, applicationDeadline: { $lte: new Date(now.getTime() + 14 * DAY) } }] })
      .sort({ applicationDeadline: 1 }).limit(3).select("title applicationDeadline author companyId").populate("company", "companyName companyLogo").lean(),
    Interview.find({ application_id: { $in: recent.map(({ _id }) => _id) }, ...upcoming(now) }).sort({ startAt: -1 }).select("application_id startAt date").lean(),
  ]);
  type Named = { companyName?: string } | null;
  const nameOf = (company: unknown) => (company as Named)?.companyName || "An employer";
  const jobOf = (job: unknown) => job as { title?: string; company?: Named } | null;
  const next = new Map(meetings.map((row) => [String(row.application_id), row.startAt || row.date]));
  const askedFor = new Set(interviewTimes.map((row) => String(row.application_id)));
  return {
    profileStrength: profileStrength(seeker as Partial<ISeeker> | null, account?.image),
    profileGaps: profileGaps(seeker as Partial<ISeeker> | null, account?.image),
    resumeLink: seeker?.resume?.resumeLink || "",
    applications: { total: byStage.reduce((sum, { count }) => sum + count, 0), thisWeek, hired: byStage.find(({ stage }) => stage === "hired")?.count || 0, stages: byStage, perWeek },
    interviews: { total: interviewCount, next: interviews },
    waiting: { interviewTimes: interviewTimes.length, jobOffers: jobOffers.length, talkOffers: talkOffers.length, tests: tests.length, messages },
    /** The same, by name and with the last day to answer. */
    waitingFor: [
      ...jobOffers.map((row) => ({ kind: "job-offer", id: row._id, company: nameOf(jobOf(row.job_id)?.company), title: jobOf(row.job_id)?.title, until: row.offer?.expiresAt })),
      ...interviewTimes.map((row) => ({ kind: "interview-time", id: row.application_id, company: nameOf(row.companyId), title: jobOf(row.job_id)?.title, until: row.expiresAt })),
      ...talkOffers.map((row) => ({ kind: "talk-offer", id: row._id, company: nameOf(row.companyId), until: row.expiresAt })),
      ...tests.map((row) => ({ kind: "test", id: row._id, company: nameOf(row.companyId), title: row.title, until: row.expiresAt })),
    ].slice(0, 6),
    recent: recent.map((row) => ({ ...row, interviewAt: next.get(String(row._id)), chooseTime: askedFor.has(String(row._id)) })),
    closing,
  };
};

export const getRecruiterDashboardStats = async (recruiterId: string) => {
  const { company, teamRole } = await companyForActor(recruiterId, "view");
  // Interviewers see their own interviews, not everyone's applicants.
  const seesApplicants = teamRole !== "interviewer";
  const owner = jobOwnerFilter(company), kept = { ...owner, isDeleted: { $ne: true } }, now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * DAY), twoMonthsAgo = new Date(now.getTime() - 60 * DAY);
  const jobIds = (await Job.find(kept).select("_id").lean()).map(({ _id }) => _id);
  const received = { job_id: { $in: jobIds }, ...live };
  const interviewScope = seesApplicants ? { job_id: { $in: jobIds } } : { job_id: { $in: jobIds }, interviewer: new Types.ObjectId(recruiterId) };
  const [usage, { entitlement }, recentJobs, previousJobs, recentApplicants, previousApplicants, byStage, perDay, interviewCount, interviews, toFinish,
    offersOut, offersAccepted, messages, drafts, closing, newest, salaryStats, openList, toRate, unread] = await Promise.all([
    getUsage(company), currentEntitlement(String(company._id)),
    Job.countDocuments({ ...kept, createdAt: { $gte: monthAgo } }), Job.countDocuments({ ...kept, createdAt: { $gte: twoMonthsAgo, $lt: monthAgo } }),
    Application.countDocuments({ ...received, createdAt: { $gte: monthAgo } }), Application.countDocuments({ ...received, createdAt: { $gte: twoMonthsAgo, $lt: monthAgo } }),
    stages(received), overTime(received, now, 30, 1),
    Interview.countDocuments({ ...interviewScope, ...upcoming(now) }),
    Interview.find({ ...interviewScope, ...upcoming(now) }).sort({ startAt: 1, date: 1 }).limit(4).select("job_id interviewee date start_time timeZone startAt endAt type round meet_link application_id")
      .populate("job_id", "title").populate("interviewee", "name image").lean(),
    Interview.countDocuments({ ...interviewScope, status: "scheduled", endAt: { $lt: now } }),
    Application.countDocuments({ ...received, status: "offer", "offer.status": "sent", "offer.expiresAt": { $gt: now } }),
    Application.countDocuments({ ...received, status: "offer", "offer.status": "accepted" }),
    unreadMessages(recruiterId),
    Job.countDocuments({ ...kept, status: "draft" }),
    Job.aggregate([{ $match: { ...owner, ...publicJobFilter(now), applicationDeadline: { $gt: now, $lte: new Date(now.getTime() + 7 * DAY) } } },
      { $sort: { applicationDeadline: 1 } }, { $limit: 3 }, { $project: { title: 1, applicationDeadline: 1 } },
      { $lookup: { from: "applications", let: { job: "$_id" }, as: "received", pipeline: [{ $match: { $expr: { $eq: ["$job_id", "$$job"] }, ...live } }, { $count: "all" }] } },
      { $project: { title: 1, applicationDeadline: 1, applicants: { $ifNull: [{ $first: "$received.all" }, 0] } } }]),
    seesApplicants ? Application.find(received).sort({ createdAt: -1 }).limit(5).select("applicant job_id status createdAt viewedAt")
      .populate("applicant", "name image").populate("job_id", "title").lean() : [],
    Job.aggregate([
      { $match: { ...owner, ...publicJobFilter(now), salaryMin: { $gte: 0 }, salaryMax: { $gte: 0 } } },
      // Yearly equivalent, in the currency this company advertises in most.
      { $addFields: { factor: { $switch: { default: 1, branches: Object.entries(YEARLY_PAY_FACTORS).map(([period, factor]) =>
        ({ case: { $eq: ["$salaryPeriod", period] }, then: factor })) } } } },
      { $group: { _id: { $ifNull: ["$salaryCurrency", "USD"] }, jobs: { $sum: 1 },
        avgMin: { $avg: { $multiply: ["$salaryMin", "$factor"] } }, avgMax: { $avg: { $multiply: ["$salaryMax", "$factor"] } } } },
      { $sort: { jobs: -1, _id: 1 } }]),
    seesApplicants ? Job.find({ ...owner, ...publicJobFilter(now) }).sort({ publishedAt: -1, _id: -1 }).limit(3).select("title applicationDeadline").lean() : [],
    // Only the person who held a talk can rate it.
    Interview.find({ job_id: { $in: jobIds }, interviewer: new Types.ObjectId(recruiterId), status: { $ne: "cancelled" }, endAt: { $lt: now, $gte: twoMonthsAgo }, "scorecard.submittedAt": { $exists: false } })
      .sort({ endAt: -1 }).limit(3).select("interviewee endAt").populate("interviewee", "name").lean(),
    Message.aggregate<{ _id: Types.ObjectId; at: Date; name?: string }>([{ $match: { receiverId: new Types.ObjectId(recruiterId), isRead: false } }, { $sort: { createdAt: 1 } },
      { $group: { _id: "$conversationId", at: { $first: "$createdAt" }, sender: { $first: "$senderId" } } }, { $sort: { at: -1 } }, { $limit: 3 },
      { $lookup: { from: "users", localField: "sender", foreignField: "_id", as: "person", pipeline: [{ $project: { name: 1 } }] } }, { $project: { at: 1, name: { $first: "$person.name" } } }]),
  ]);
  const [fits, flow] = await Promise.all([applicationMatches(newest), openList.length ? Application.aggregate<{ _id: { job: Types.ObjectId; stage: string }; count: number }>([
    { $match: { job_id: { $in: openList.map(({ _id }) => _id) }, ...live } }, { $group: { _id: { job: "$job_id", stage: "$status" }, count: { $sum: 1 } } }]) : []]);
  const percentage = (current: number, previous: number) => previous === 0 ? (current > 0 ? 100 : 0) : Math.round((current - previous) / previous * 100);
  const pay = salaryStats[0], limit = entitlement.limits.activeJobs;
  return {
    activeJobs: { total: usage.activeJobs, percentage: limit ? Math.round(100 * usage.activeJobs / limit) : 0 },
    openJobs: usage.openJobs, scheduledJobs: usage.scheduledJobs, publishedJobs: usage.publishedJobs,
    quota: { used: usage.activeJobs, limit, overLimit: Math.max(0, usage.activeJobs - limit) },
    jobsCreated: { recent: recentJobs, previous: previousJobs },
    applicants: { total: byStage.reduce((sum, { count }) => sum + count, 0), percentage: percentage(recentApplicants, previousApplicants),
      recent: recentApplicants, previous: previousApplicants, stages: byStage, perDay, newest: newest.map((row, index) => ({ ...row, match: fits[index] ? { score: fits[index]!.score } : null })) },
    jobs: openList.map((job) => ({ ...job, stages: Object.fromEntries(flow.filter(({ _id }) => String(_id.job) === String(job._id)).map(({ _id, count }) => [_id.stage, count])) })),
    toRate, unread, planName: entitlement.name,
    interviews: { total: interviewCount, next: interviews },
    waiting: { newApplicants: seesApplicants ? byStage.find(({ stage }) => stage === "applied")?.count || 0 : 0, toFinish, offersOut, offersAccepted, drafts, messages },
    closing, teamRole,
    avgSalary: pay && Number.isFinite(pay.avgMin) && Number.isFinite(pay.avgMax) ? Math.round((pay.avgMin + pay.avgMax) / 2) : 0, avgSalaryCurrency: pay?._id || "USD",
  };
};
