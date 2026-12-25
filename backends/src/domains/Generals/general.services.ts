import mongoose from "mongoose";
import { activeOwnerFilter, companyForActor } from "../Company/company.access";
import Company from "../Company/company.model";
import Review from "../Reviews/review.model";
import { getUsage, currentEntitlement } from "../Billing/billing.entitlements";
import { jobOwnerFilter, postedAtField, publicJobFilter, YEARLY_PAY_FACTORS } from "../Jobs/job.lifecycle";
import Interview from "../Interviews/interviews.model";
import Job from "../Jobs/job.model";
import Notification from "../Notifications/notifications.model";
import SavedJob from "../SavedJobs/savedjob.model";
import Application from "../Applications/application.model";
import Seeker, { ISeeker } from "../Seeker/seeker.model";
import User from "../User/user.model";
import { profileStrength } from "../Seeker/profile-strength";
import Contact, { IContact } from "./contact.model";

const getHeaderStats = async (userId: string) => {
  const [unreadNotificationsCount, savedJobsCount] = await Promise.all([
    Notification.countDocuments({
      receiver: userId,
      isRead: false,
      isDeleted: false,
    }),
    SavedJob.countDocuments({ userId }),
  ]);

  return {
    unreadNotificationsCount,
    savedJobsCount,
  };
};

/** Use the same public eligibility policy as /job and careers. Never cache
 * aggregate counts independently of the job mutation version. */
const getCategoryStats = async () => Job.aggregate([
  { $match: publicJobFilter() },
  { $match: { category: { $type: "string", $ne: "" } } },
  { $group: { _id: "$category", count: { $sum: 1 } } },
  { $project: { _id: 0, category: "$_id", count: 1 } },
  { $sort: { count: -1 } },
]);
const getSubcategoryStats = async () => Job.aggregate([
  { $match: publicJobFilter() },
  { $match: { subcategory: { $type: "string", $ne: "" } } },
  { $group: { _id: "$subcategory", count: { $sum: 1 } } },
  { $project: { _id: 0, subcategory: "$_id", count: 1 } },
  { $sort: { count: -1 } },
]);

/** Real figures for the home page, and the places that have open jobs ("Dhaka, Bangladesh" counts for Bangladesh). */
const getDiscoveryTotals = async () => {
  const [row] = await Job.aggregate([{ $match: publicJobFilter() }, { $facet: {
    totals: [{ $group: { _id: null, jobs: { $sum: 1 }, authors: { $addToSet: "$author" } } },
      { $project: { _id: 0, jobs: 1, companies: { $size: "$authors" } } }],
    locations: [{ $match: { location: { $type: "string", $ne: "" } } },
      { $group: { _id: { $trim: { input: { $arrayElemAt: [{ $split: ["$location", ","] }, -1] } } }, count: { $sum: 1 } } },
      { $match: { _id: { $nin: ["", "Remote", "remote"] } } },
      { $sort: { count: -1, _id: 1 } }, { $limit: 30 }, { $project: { _id: 0, name: "$_id", count: 1 } }],
  } }]);
  return { totals: row?.totals?.[0] || { jobs: 0, companies: 0 }, locations: row?.locations || [] };
};

/** Homepage: same first six jobs and sponsored ordering as /job. */
const getDiscoveryJobs = async () => {
  const now = new Date();
  return Job.aggregate([
    { $match: publicJobFilter(now) },
    { $addFields: { isSponsored: { $gt: ["$sponsoredUntil", now] }, ...postedAtField } },
    { $sort: { isSponsored: -1, postedAt: -1, _id: -1 } }, { $limit: 6 },
    { $project: { author: 1, title: 1, type: 1, location: 1, locationType: 1,
      salaryMin: 1, salaryMax: 1, salaryPeriod: 1, salaryCurrency: 1, applicationDeadline: 1, createdAt: 1, postedAt: 1, isSponsored: 1, bannerUrl: 1 } },
    { $lookup: { from: "companies", localField: "author", foreignField: "userId", as: "company",
      pipeline: [{ $project: { companyName: 1, companyLogo: 1 } }] } },
    { $unwind: { path: "$company", preserveNullAndEmptyArrays: true } },
  ]);
};

/** Best rated companies first, then those with the most open jobs. A few reviews count for less than many:
 * each company starts from three middling ones. */
const getDiscoveryCompanies = async () => Company.aggregate([
  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "owner", pipeline: [{ $match: activeOwnerFilter }, { $project: { _id: 1 } }] } },
  { $match: { "owner.0": { $exists: true }, companyName: { $type: "string", $ne: "" } } },
  { $lookup: { from: "jobs", let: { company: "$_id", owner: "$userId" }, as: "open", pipeline: [
    { $match: { ...publicJobFilter(), $expr: { $or: [{ $eq: ["$companyId", "$$company"] }, { $eq: ["$author", "$$owner"] }] } } }, { $count: "jobs" }] } },
  { $set: { openJobs: { $ifNull: [{ $first: "$open.jobs" }, 0] }, count: { $ifNull: ["$reviewStats.reviews", 0] } } },
  { $match: { $or: [{ openJobs: { $gt: 0 } }, { count: { $gt: 0 } }] } },
  { $set: { score: { $divide: [{ $add: [{ $multiply: [{ $ifNull: ["$reviewStats.average", 0] }, "$count"] }, 10.5] }, { $add: ["$count", 3] }] } } },
  { $sort: { score: -1, openJobs: -1, _id: -1 } }, { $limit: 10 },
  { $project: { companyName: 1, companyLogo: 1, industries: 1, companyLocation: 1, openJobs: 1, "reviewStats.average": 1, "reviewStats.reviews": 1, "verification.status": 1 } },
]);

/** What people liked about working somewhere: published reviews of four stars or more, without anything about the author. */
const getDiscoveryReviews = async () => Review.aggregate([
  { $match: { kind: "review", status: "published", rating: { $gte: 4 }, pros: { $type: "string", $ne: "" } } },
  { $sort: { publishedAt: -1, _id: -1 } }, { $limit: 30 },
  { $lookup: { from: "companies", localField: "companyId", foreignField: "_id", as: "company", pipeline: [
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "owner", pipeline: [{ $match: activeOwnerFilter }, { $project: { _id: 1 } }] } },
    { $match: { "owner.0": { $exists: true } } }, { $project: { companyName: 1, companyLogo: 1 } }] } },
  { $unwind: "$company" }, { $limit: 8 },
  { $project: { title: 1, pros: { $substrCP: ["$pros", 0, 260] }, rating: 1, role: 1, employment: 1, company: 1 } },
]);

const getTopJobs = async () => {
  const topJobIds = await Application.aggregate([
    { $match: { isWithdrawn: { $ne: true } } },
    { $group: { _id: "$job_id", count: { $sum: 1 } } },
    { $sort: { count: -1 } }, { $limit: 10 },
  ]);
  const ids = topJobIds.map(item => item._id);
  const eligible = publicJobFilter();
  const jobs = ids.length ? await Job.find({ _id: { $in: ids }, ...eligible })
    .populate("company", "companyLogo companyName")
    .select("title type author createdAt publishedAt salaryMin salaryMax salaryPeriod salaryCurrency location locationType applicationDeadline bannerUrl")
    .lean() : [];
  if (jobs.length >= 6) return jobs;
  return Job.find(eligible).sort({ publishedAt: -1, _id: -1 }).limit(10)
    .populate("company", "companyLogo companyName")
    .select("title type author createdAt publishedAt salaryMin salaryMax salaryPeriod salaryCurrency location locationType applicationDeadline bannerUrl")
    .lean();
};

const getSeekerDashboardStats = async (userId: string) => {
  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 7);

  const [seeker, account, totalApplications, weeklyApplications, hiredApplications] =
    await Promise.all([
      Seeker.findOne({ userId }).lean(),
      User.findById(userId).select("image").lean(),
      Application.countDocuments({ applicant: userId, isWithdrawn: { $ne: true } }),
      Application.countDocuments({
        applicant: userId, isWithdrawn: { $ne: true },
        createdAt: { $gte: startOfWeek },
      }),
      Application.countDocuments({ applicant: userId, status: "hired", isWithdrawn: { $ne: true } }),
    ]);

  // Dynamic import or mongoose.model to avoid circular dependency if any
  const interviewCount = await mongoose
    .model("Interview")
    .countDocuments({ interviewee: userId });

  return {
    profileStrength: profileStrength(seeker as Partial<ISeeker> | null, account?.image),
    resumeLink: seeker?.resume?.resumeLink || "",
    applications: {
      total: totalApplications,
      thisWeek: weeklyApplications,
      hired: hiredApplications,
    },
    interviews: {
      total: interviewCount,
    },
  };
};

const getAppliedJobIds = async (userId: string) => {
  const applications = await Application.find({ applicant: userId, isWithdrawn: { $ne: true } })
    .select("job_id")
    .lean();
  return applications.map((app) => app.job_id.toString());
};

const getSavedJobIds = async (userId: string) => {
  const savedJobs = await SavedJob.find({ userId }).select("jobId").lean();
  return savedJobs.map((savedJob) => savedJob.jobId.toString());
};

const submitContactForm = async (contactData: Partial<IContact>) => {
  const contact = new Contact(contactData);
  return await contact.save();
};

const getRecruiterDashboardStats = async (recruiterId: string) => {
  const { company } = await companyForActor(recruiterId, "view");
  const owner = jobOwnerFilter(company);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400_000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 86400_000);
  const jobs = await Job.find({ ...owner, isDeleted: { $ne: true } }).select("_id").lean();
  const jobIds = jobs.map(job => job._id);
  const [usage, { entitlement }, recentJobs, previousJobs, totalApplicants, recentApplicants,
    previousApplicants, interviews, salaryStats] = await Promise.all([
    getUsage(company), currentEntitlement(String(company._id)),
    Job.countDocuments({ ...owner, isDeleted: { $ne: true }, createdAt: { $gte: thirtyDaysAgo } }),
    Job.countDocuments({ ...owner, isDeleted: { $ne: true }, createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
    Application.countDocuments({ job_id: { $in: jobIds }, isWithdrawn: { $ne: true } }),
    Application.countDocuments({ job_id: { $in: jobIds }, isWithdrawn: { $ne: true }, createdAt: { $gte: thirtyDaysAgo } }),
    Application.countDocuments({ job_id: { $in: jobIds }, isWithdrawn: { $ne: true }, createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
    Interview.countDocuments({ job_id: { $in: jobIds }, status: "scheduled", date: { $gte: now } }),
    Job.aggregate([
      { $match: { ...owner, ...publicJobFilter(now), salaryMin: { $gte: 0 }, salaryMax: { $gte: 0 } } },
      // Yearly equivalent, in the currency this company advertises in most.
      { $addFields: { factor: { $switch: { default: 1, branches: Object.entries(YEARLY_PAY_FACTORS).map(([period, factor]) =>
        ({ case: { $eq: ["$salaryPeriod", period] }, then: factor })) } } } },
      { $group: { _id: { $ifNull: ["$salaryCurrency", "USD"] }, jobs: { $sum: 1 },
        avgMin: { $avg: { $multiply: ["$salaryMin", "$factor"] } }, avgMax: { $avg: { $multiply: ["$salaryMax", "$factor"] } } } },
      { $sort: { jobs: -1, _id: 1 } },
    ]),
  ]);
  const percentage = (current: number, previous: number) => previous === 0 ?
    (current > 0 ? 100 : 0) : Math.round((current - previous) / previous * 100);
  const avgSalary = salaryStats[0] && Number.isFinite(salaryStats[0].avgMin) && Number.isFinite(salaryStats[0].avgMax) ?
    Math.round((salaryStats[0].avgMin + salaryStats[0].avgMax) / 2) : 0;
  return {
    activeJobs: { total: usage.activeJobs,
      percentage: entitlement.limits.activeJobs ? Math.round(100 * usage.activeJobs / entitlement.limits.activeJobs) : 0 },
    openJobs: usage.openJobs, scheduledJobs: usage.scheduledJobs, publishedJobs: usage.publishedJobs,
    quota: { used: usage.activeJobs, limit: entitlement.limits.activeJobs, overLimit: Math.max(0, usage.activeJobs - entitlement.limits.activeJobs) },
    jobsCreated: { recent: recentJobs, previous: previousJobs },
    applicants: { total: totalApplicants, percentage: percentage(recentApplicants, previousApplicants) },
    interviews: { total: interviews }, avgSalary, avgSalaryCurrency: salaryStats[0]?._id || "USD",
  };
};

export default {
  getHeaderStats,
  getCategoryStats,
  getSubcategoryStats,
  getTopJobs,
  getDiscoveryJobs,
  getDiscoveryTotals,
  getDiscoveryCompanies,
  getDiscoveryReviews,
  getSeekerDashboardStats,
  getAppliedJobIds,
  submitContactForm,
  getRecruiterDashboardStats,
  getSavedJobIds,
};
