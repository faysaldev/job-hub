import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { paging } from "../../lib/query";
import { skillPatterns } from "../../lib/skills";
import { currentEntitlement } from "../Billing/billing.entitlements";
import Application from "../Applications/application.model";
import { jobForActor } from "../Company/company.access";
import CompanyMember from "../Company/company.member.model";
import Job, { IJob } from "../Jobs/job.model";
import { publicJobFilter } from "../Jobs/job.lifecycle";
import CompanyCandidate from "../Seeker/company-candidate.model";
import Seeker, { ISeeker } from "../Seeker/seeker.model";
import User from "../User/user.model";
import { Match, matchScore } from "./match.score";

/** Below this a suggestion is more noise than help. */
const MINIMUM_SCORE = 40;
/** The newest records that share a skill. Keeps one request bounded however large the site grows. */
const POOL = 1000;
const JOB_FIELDS = "title type location locationType country salaryMin salaryMax salaryPeriod salaryCurrency experienceLevel skills " +
  "positions applicationDeadline publishedAt createdAt author createdBy companyId";
/** What any visitor can already see on a public profile. Preferences such as expected pay stay with the candidate. */
const PUBLIC_SEEKER_FIELDS = "userId userLocation designation skills experienceLevel availability jobType totalExperience badges.skill badges.earnedAt";
const OWN_SEEKER_FIELDS = "skills experienceLevel userLocation jobType preferences badges.skill";
const activeSeeker = { role: "seeker" as const, isDeleted: { $ne: true }, suspendedAt: { $exists: false }, isEmailVerified: true };

const anySkill = (skills: string[]) => ({ skills: { $in: skills.slice(0, 150).flatMap(skillPatterns) } });
const ranked = <T extends { match: Match | null }>(rows: T[]) => rows.filter((row) => row.match && row.match.score >= MINIMUM_SCORE &&
  row.match.matchedSkills.length).sort((a, b) => b.match!.score - a.match!.score || b.match!.verifiedSkills.length - a.match!.verifiedSkills.length); // Stable: equal scores stay newest first.
const pageOf = <T>(rows: T[], query: Record<string, unknown>) => {
  const { page, limit } = paging(query);
  return { rows: rows.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) } };
};

/** "Jobs for you": open jobs that fit, without those already applied to or from people either side has blocked. */
export const recommendedJobs = async (userId: string, query: Record<string, unknown>) => {
  const seeker = await Seeker.findOne({ userId }).select(OWN_SEEKER_FIELDS).lean<ISeeker>();
  if (!seeker?.skills?.length) return { needsSkills: true, jobs: [], pagination: pageOf([], query).pagination };
  const [applied, me, blockers] = await Promise.all([
    Application.distinct("job_id", { applicant: new Types.ObjectId(userId), isWithdrawn: { $ne: true } }),
    User.findById(userId).select("+blockedUsers").lean(),
    User.distinct("_id", { blockedUsers: userId }),
  ]);
  const avoid = [...(me?.blockedUsers || []), ...blockers];
  const jobs = await Job.find({ ...publicJobFilter(), ...anySkill(seeker.skills), _id: { $nin: applied },
    author: { $nin: avoid }, createdBy: { $nin: avoid } })
    .select(JOB_FIELDS).sort({ publishedAt: -1, _id: -1 }).limit(POOL).lean<IJob[]>();
  const fitting = ranked(jobs.map((job) => ({ job, match: matchScore(job, seeker) })));
  // The jobs were read newest first, so this only has to undo the ranking.
  if (query.sort === "newest") { const place = new Map(jobs.map((job, index) => [job, index])); fitting.sort((a, b) => place.get(a.job)! - place.get(b.job)!); }
  const { rows, pagination } = pageOf(fitting, query);
  const shown = await Job.populate(rows.map((row) => row.job), { path: "company", select: "companyName companyLogo" });
  return { needsSkills: false, pagination,
    jobs: shown.map((job, index) => {
      const { author: _author, createdBy: _createdBy, ...visible } = job as IJob;
      return { ...visible, match: rows[index].match };
    }) };
};

/** The signed-in seeker's own score for the given open jobs, by job ID. Null: not enough to compare. */
export const jobMatches = async (userId: string, ids: string[]) => {
  const seeker = await Seeker.findOne({ userId }).select(OWN_SEEKER_FIELDS).lean<ISeeker>();
  const jobs = await Job.find({ _id: { $in: ids }, ...publicJobFilter() }).select(JOB_FIELDS).lean<IJob[]>();
  return { needsSkills: !seeker?.skills?.length,
    matches: Object.fromEntries(jobs.map((job) => [String(job._id), seeker ? matchScore(job, seeker) : null])) };
};

/** Suggested candidates for one of the company's jobs: only people who chose to be found, never someone who
 * applied already, and nobody who blocked, or was blocked by, a person on the hiring team. */
export const suggestedCandidates = async (jobId: string, actorId: string, query: Record<string, unknown>) => {
  const { job, company } = await jobForActor(jobId, actorId, "applications");
  if (!job.skills?.length) return { needsSkills: true, candidates: [], pagination: pageOf([], query).pagination };
  const members = await CompanyMember.distinct("userId", { companyId: company._id, status: "active" });
  const team = [company.userId, new Types.ObjectId(actorId), ...members.filter(Boolean)] as Types.ObjectId[];
  const [applicants, blockedByTeam] = await Promise.all([
    Application.distinct("applicant", { job_id: job._id }),
    User.distinct("blockedUsers", { _id: { $in: team } }),
  ]);
  const seekers = await Seeker.find({ "privacy.profileVisibility": "public", "privacy.searchable": true, "privacy.hiddenFrom": { $ne: company._id }, ...anySkill(job.skills),
    userId: { $nin: [...applicants, ...blockedByTeam] } })
    .select(PUBLIC_SEEKER_FIELDS).sort({ updatedAt: -1, _id: -1 }).limit(POOL).lean<ISeeker[]>();
  const people = new Map((await User.find({ _id: { $in: seekers.map((row) => row.userId) }, ...activeSeeker, blockedUsers: { $nin: team } })
    .select("name image").lean()).map((user) => [String(user._id), user]));
  const fitting = ranked(seekers.filter((row) => people.has(String(row.userId))).map((seeker) => ({ seeker, match: matchScore(job, seeker) })));
  // The plan decides how many of the best ones a company sees for each job.
  const limit = (await currentEntitlement(String(company._id))).entitlement.limits.suggestedCandidates;
  const { rows, pagination } = pageOf(fitting.slice(0, limit), query);
  const bookmarks = new Map((await CompanyCandidate.find({ companyId: company._id, seekerId: { $in: rows.map((row) => row.seeker._id) } })
    .select("seekerId status").lean()).map((row) => [String(row.seekerId), row.status]));
  return { needsSkills: false, pagination, plan: { limit, hidden: Math.max(0, fitting.length - limit) }, candidates: rows.map(({ seeker: { userId, ...profile }, match }) => {
    const { name, image } = people.get(String(userId))!;
    return { ...profile, name, image, match, bookmark: bookmarks.get(String(profile._id)) || "none" };
  }) };
};

/** Scores for a page of applications. Candidates with a private profile get none: a score would reveal
 * which skills that hidden profile lists. */
export const applicationMatches = async (rows: { job_id?: unknown; applicant?: unknown }[]) => {
  const idOf = (value: unknown) => String((value as { _id?: unknown } | null)?._id ?? value);
  const isId = (id: string) => Types.ObjectId.isValid(id);
  const [jobs, seekers] = await Promise.all([
    Job.find({ _id: { $in: rows.map((row) => idOf(row.job_id)).filter(isId) } }).select(JOB_FIELDS).lean<IJob[]>(),
    Seeker.find({ userId: { $in: rows.map((row) => idOf(row.applicant)).filter(isId) }, "privacy.profileVisibility": "public" })
      .select(PUBLIC_SEEKER_FIELDS).lean<ISeeker[]>(),
  ]);
  const jobById = new Map(jobs.map((job) => [String(job._id), job]));
  const seekerByUser = new Map(seekers.map((seeker) => [String(seeker.userId), seeker]));
  return rows.map((row) => {
    const job = jobById.get(idOf(row.job_id)), seeker = seekerByUser.get(idOf(row.applicant));
    return job && seeker ? matchScore(job, seeker) : null;
  });
};

export const parseIds = (value: unknown) => {
  const ids = [...new Set(String(value || "").split(",").filter(Boolean))];
  if (!ids.length || ids.length > 50 || !ids.every((id) => /^[a-f0-9]{24}$/i.test(id))) throw new AppError("Send 1 to 50 job IDs", 400);
  return ids;
};
