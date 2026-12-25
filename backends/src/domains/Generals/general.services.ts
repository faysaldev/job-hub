import { activeOwnerFilter } from "../Company/company.access";
import Company from "../Company/company.model";
import Review from "../Reviews/review.model";
import { postedAtField, publicJobFilter } from "../Jobs/job.lifecycle";
import Job from "../Jobs/job.model";
import Notification from "../Notifications/notifications.model";
import SavedJob from "../SavedJobs/savedjob.model";
import Application from "../Applications/application.model";
import { getRecruiterDashboardStats, getSeekerDashboardStats, recruiterMenuCounts, seekerMenuCounts } from "./general.dashboards";
import { notifyAdmins } from "../Operations/operations.notice";
import { adminMenuCounts } from "../Operations/operations.records";
import Contact, { IContact } from "./contact.model";

const getHeaderStats = async (userId: string, role?: string) => {
  const [unreadNotificationsCount, savedJobsCount, menu] = await Promise.all([
    Notification.countDocuments({
      receiver: userId,
      isRead: false,
      isDeleted: false,
    }),
    SavedJob.countDocuments({ userId }),
    role === "seeker" ? seekerMenuCounts(userId) : role === "recruiter" ? recruiterMenuCounts(userId) : role === "admin" ? adminMenuCounts() : undefined,
  ]);

  return {
    unreadNotificationsCount,
    savedJobsCount,
    ...(menu ? { menu } : {}),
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

/** Homepage: same first jobs and sponsored ordering as /job. */
const getDiscoveryJobs = async () => {
  const now = new Date();
  return Job.aggregate([
    { $match: publicJobFilter(now) },
    { $addFields: { isSponsored: { $gt: ["$sponsoredUntil", now] }, ...postedAtField } },
    { $sort: { isSponsored: -1, postedAt: -1, _id: -1 } }, { $limit: 9 },
    { $project: { author: 1, title: 1, type: 1, location: 1, locationType: 1, skills: { $slice: [{ $ifNull: ["$skills", []] }, 3] },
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
  { $project: { companyName: 1, companyLogo: 1, industries: 1, companyLocation: 1, companySize: 1, description: 1, openJobs: 1, "reviewStats.average": 1, "reviewStats.reviews": 1, "verification.status": 1 } },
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
  const saved = await contact.save();
  void notifyAdmins(`New support request: ${saved.subject}`, "/admin/support", `support:${saved._id}`);
  return saved;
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
