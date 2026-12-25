import Company, { FUNDING_STAGES, ICompany } from "./company.model";
import Job from "../Jobs/job.model";
import { publicJobFilter } from "../Jobs/job.lifecycle";
import { assertId, escapeRegex, paging } from "../../lib/query";
import { assertOwnedPublicImage } from "../Asset/asset.services";
import jobService from "../Jobs/job.services";
import { activeOwnerFilter, companyForActor } from "./company.access";
import { AppError } from "../../lib/errors";
import CompanyMember from "./company.member.model";

export const createCompanyService = async (
  companyData: Partial<ICompany>,
): Promise<ICompany> => {
  if (await Company.exists({ userId: companyData.userId })) throw new AppError("Company already exists", 409);
  if (await CompanyMember.exists({ userId: companyData.userId, status: "active" })) throw new AppError("Leave your existing team before creating a company", 409);
  if (companyData.companyLogo) await assertOwnedPublicImage(companyData.companyLogo, String(companyData.userId), "company-logo");
  const name = String(companyData.companyName || "company");
  const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "company";
  const proposed = companyData.careersSlug || `${slug}-${String(companyData.userId).slice(-6).toLowerCase()}`;
  if (await Company.exists({ careersSlug: proposed })) throw new AppError("Career-page address already taken", 409);
  const company = new Company({ ...companyData, careersSlug: proposed });
  const created = await company.save();
  await jobService.clearJobCache();
  return created;
};

export const getCompanyService = async (
  id: string,
): Promise<ICompany | null> => {
  assertId(id);
  const company = await Company.findById(id)
    .populate({ path: "userId", select: "name image",
      match: activeOwnerFilter })
    .populate({
      path: "jobs",
      match: publicJobFilter(),
      select:
        "title type location locationType salaryMax salaryMin salaryPeriod salaryCurrency skills bannerUrl",
    });
  if (!company?.userId) return null;
  // Public company pages expose verification status, not internal reviewer notes.
  const result = company.toObject();
  if (result.verification) result.verification = { status: result.verification.status };
  return result as ICompany;
};

export const getCompanyByUserIdService = async (
  userId: string,
): Promise<ICompany | null> => {
  try {
    const { company } = await companyForActor(userId);
    return await Company.findById(company._id).populate("userId", "name email image role phoneNumber");
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 403) return null;
    throw error;
  }
};

/** Single aggregate and facet: no inaccurate count after populate removes inactive accounts. */
export const getAllCompaniesService = async (query: any = {}): Promise<any> => {
  const { search, industries, companySize, location, startup, hiring } = query;
  const filters: any = {};
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filters.$or = [{ companyName: pattern }, { companyLocation: pattern }, { description: pattern }];
  }
  if (industries) filters.industries = new RegExp(escapeRegex(industries), "i");
  if (companySize) filters.companySize = companySize;
  if (startup !== undefined) {
    if (startup !== "any" && !FUNDING_STAGES.includes(startup)) throw new AppError("Invalid funding stage", 400);
    filters["startup.stage"] = startup === "any" ? { $exists: true } : startup;
  }
  if (location) filters.companyLocation = new RegExp(escapeRegex(location), "i");
  if (hiring === "true") {
    const [companies, owners] = await Promise.all([Job.distinct("companyId", publicJobFilter()), Job.distinct("author", publicJobFilter())]);
    filters.$and = [{ $or: [{ _id: { $in: companies } }, { userId: { $in: owners } }] }];
  }
  const bounds = paging(query);
  const skip = (bounds.page - 1) * bounds.limit;
  const result = await Company.aggregate([
    { $match: filters },
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "activeUser", pipeline: [
      { $match: activeOwnerFilter },
      { $project: { name: 1, image: 1, role: 1 } },
    ] } },
    { $unwind: "$activeUser" },
    { $sort: { createdAt: -1 } },
    { $facet: {
      rows: [{ $skip: skip }, { $limit: bounds.limit },
        { $lookup: { from: "jobs", let: { company: "$_id", owner: "$userId" }, as: "open", pipeline: [
          { $match: { ...publicJobFilter(), $expr: { $or: [{ $eq: ["$companyId", "$$company"] }, { $eq: ["$author", "$$owner"] }] } } },
          { $count: "jobs" }] } },
        { $set: { userId: "$activeUser", openJobs: { $ifNull: [{ $first: "$open.jobs" }, 0] } } },
        { $project: { companyName: 1, companyLogo: 1, companySize: 1, industries: 1,
          companyLocation: 1, website: 1, description: 1, careersSlug: 1,
          careersEnabled: 1, createdAt: 1, userId: 1, reviewStats: 1, startup: 1, openJobs: 1, "verification.status": 1 } }],
      meta: [{ $count: "total" }],
    } },
  ]);
  const total = result[0]?.meta?.[0]?.total || 0;
  return { companies: result[0]?.rows || [], pagination: {
    total, page: bounds.page, limit: bounds.limit, totalPages: Math.ceil(total / bounds.limit),
  } };
};

export const updateCompanyService = async (
  id: string,
  companyData: Partial<ICompany>,
): Promise<ICompany | null> => {
  return await Company.findByIdAndUpdate(
    id,
    { $set: companyData },
    { returnDocument: "after", runValidators: true },
  ).populate("userId", "name email image role phoneNumber");
};

export const updateCompanyByUserIdService = async (
  userId: string,
  companyData: Partial<ICompany>,
): Promise<ICompany | null> => {
  const { company } = await companyForActor(userId, "company");
  if (companyData.companyLogo) await assertOwnedPublicImage(companyData.companyLogo, userId, "company-logo");
  if (companyData.careersSlug && companyData.careersSlug !== company.careersSlug &&
      await Company.exists({ careersSlug: companyData.careersSlug })) throw new AppError("Career-page address already taken", 409);
  // Verification vouches for a specific name and website; changing either needs a new review.
  const identityChanged = (["companyName", "website"] as const).some(key =>
    companyData[key] !== undefined && companyData[key] !== (company[key] || ""));
  const resetVerification = identityChanged && company.verification?.status === "verified";
  const result = await Company.findOneAndUpdate(
    { _id: company._id },
    { $set: { ...companyData, ...(resetVerification ? { "verification.status": "unverified" } : {}) },
      ...(resetVerification ? { $unset: { "verification.requestedAt": "", "verification.reviewedAt": "",
        "verification.reviewedBy": "", "verification.reason": "" } } : {}) },
    { returnDocument: "after", runValidators: true },
  ).populate("userId", "name email image role phoneNumber");
  if (result) await jobService.clearJobCache();
  return result;
};
