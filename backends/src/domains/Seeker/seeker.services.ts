import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { knownSkillPatterns, skillPatterns } from "../../lib/skills";
import Seeker, { ISeeker } from "./seeker.model";
import ActivityLog from "./activity.model";
import { assertId, escapeRegex, paging } from "../../lib/query";
import { assertOwnedResume } from "../Asset/asset.services";
import { AppError } from "../../lib/errors";
import { isWebLink } from "../../lib/links";
import { profileStrength } from "./profile-strength";
import { companyOfViewer, isHiddenFrom, notHiddenFrom, type Viewer } from "./hidden-companies";
import Company from "../Company/company.model";

const assertSalaryRange = (preferences?: ISeeker["preferences"]) => {
  const { expectedSalaryMin: min, expectedSalaryMax: max } = preferences || {};
  if (min != null && max != null && min > max) throw new AppError("Validation failed", 400, true,
    [{ field: "preferences.expectedSalaryMin", message: "Minimum expected salary cannot exceed the maximum" }]);
};

/** A new one each time offers are switched on, so what an employer noted earlier leads nowhere. */
const newTalentId = () => randomBytes(12).toString("base64url");

/** A resume record without a link is no resume. Stored, it looks like one to whatever reads the profile. */
const hasResume = (resume?: { resumeLink?: string }) => !!resume?.resumeLink;

export const createSeekerService = async (
  seekerData: Partial<ISeeker>,
): Promise<ISeeker> => {
  const existing = await Seeker.exists({ userId: seekerData.userId });
  if (existing) throw new AppError("Seeker profile already exists", 409);
  assertSalaryRange(seekerData.preferences);
  if (seekerData.resume?.resumeLink) await assertOwnedResume(seekerData.resume.resumeLink, String(seekerData.userId));
  const seeker = new Seeker({ ...seekerData, ...(hasResume(seekerData.resume) ? {} : { resume: undefined }), ...(seekerData.privacy?.openToOffers ? { talentId: newTalentId() } : {}) });
  return await seeker.save();
};

export const getSeekerService = async (id: string, viewer?: Viewer): Promise<ISeeker | null> => {
  assertId(id);
  // Public candidate pages do not reveal email, phone or resume URLs. The owner may look at a private one, too.
  const seeker = await Seeker.findOne({ _id: id, $or: [{ "privacy.profileVisibility": "public" }, ...(viewer ? [{ userId: viewer._id }] : [])] })
    .select("-resume -profileStrength -preferences -badges.score -privacy.openToOffers")
    .populate({ path: "userId", select: "name image role",
      match: { isDeleted: { $ne: true }, suspendedAt: { $exists: false }, isEmailVerified: true, role: "seeker" } });
  if (!seeker?.userId) return null;
  const owner = String(seeker.userId._id);
  if (viewer?._id !== owner && await isHiddenFrom({ userId: seeker.userId._id, privacy: seeker.privacy }, viewer, await companyOfViewer(viewer))) return null;
  // Profiles saved before links were validated may still hold unsafe ones.
  const profile = seeker.toObject();
  delete profile.privacy?.hiddenFrom;
  if (!isWebLink(profile.portfolio)) delete profile.portfolio;
  for (const project of profile.recentProjects || []) if (!isWebLink(project.live_url)) delete project.live_url;
  for (const site of ["linkedin", "github", "twitter"] as const)
    if (profile.socialProfiles && !isWebLink(profile.socialProfiles[site])) delete profile.socialProfiles[site];
  return profile as ISeeker;
};

export const getSeekerByUserIdService = async (
  userId: string,
): Promise<ISeeker | null> => {
  const seeker = await Seeker.findOne({ userId: new Types.ObjectId(userId) }).populate(
    "userId",
    "name email image role phoneNumber",
  ).populate("privacy.hiddenFrom", "companyName companyLogo companyLocation");
  if (seeker) seeker.profileStrength = profileStrength(seeker, (seeker.userId as unknown as { image?: string })?.image);
  return seeker;
};

/** Stable count + page over only active, verified candidate accounts. */
export const getAllSeekersService = async (query: any = {}, viewer?: Viewer) => {
  const { search, skills, location, experienceLevel, jobType, availability, totalExperience } = query;
  const filters: any = { "privacy.profileVisibility": "public", "privacy.searchable": true, ...notHiddenFrom(viewer, await companyOfViewer(viewer)) };
  if (skills) {
    const names = Array.isArray(skills) ? skills : String(skills).split(",");
    const wanted = names.slice(0, 20).map((item: unknown) => String(item).trim()).filter(Boolean);
    if (wanted.length) filters.$and = wanted.map((name: string) => ({ skills: { $in: skillPatterns(name) } }));
  }
  if (location) filters.userLocation = new RegExp(escapeRegex(location), "i");
  // Kept apart from the rest: each choice is counted as if nothing else in its own group were chosen.
  const chosen = Object.fromEntries(Object.entries({ experienceLevel, jobType, availability }).filter(([, value]) => value).map(([name, value]) => [name, String(value)]));
  const counted = (name: string) => [{ $match: Object.fromEntries(Object.entries(chosen).filter(([other]) => other !== name)) }, { $sortByCount: `$${name}` }];
  if (totalExperience) filters.totalExperience = new RegExp(escapeRegex(totalExperience), "i");
  const bounds = paging(query);
  const skip = (bounds.page - 1) * bounds.limit;
  const pipeline: any[] = [
    { $match: filters },
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "candidate", pipeline: [
      { $match: { isDeleted: { $ne: true }, suspendedAt: { $exists: false }, isEmailVerified: true, role: "seeker" } },
      { $project: { name: 1, image: 1, role: 1 } },
    ] } },
    { $unwind: "$candidate" },
  ];
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    pipeline.push({ $match: { $or: [
      { designation: pattern }, { aboutMe: pattern }, { skills: pattern }, { skills: { $in: knownSkillPatterns(search) } }, { "candidate.name": pattern },
    ] } });
  }
  pipeline.push({ $sort: { createdAt: -1 } }, { $facet: {
    rows: [ { $match: chosen }, { $skip: skip }, { $limit: bounds.limit },
      { $project: { userId: "$candidate", userLocation: 1, designation: 1, aboutMe: 1, skills: 1,
        portfolio: { $cond: [{ $regexMatch: { input: { $ifNull: ["$portfolio", ""] }, regex: "^https?://", options: "i" } }, "$portfolio", "$$REMOVE"] },
        experienceLevel: 1, availability: 1, jobType: 1, totalExperience: 1, "badges.skill": 1 } } ],
    meta: [{ $match: chosen }, { $count: "total" }],
    experienceLevel: counted("experienceLevel"), availability: counted("availability"), jobType: counted("jobType"),
  } });
  const result = await Seeker.aggregate(pipeline);
  const total = result[0]?.meta?.[0]?.total || 0;
  const counts = Object.fromEntries((["experienceLevel", "availability", "jobType"] as const).map((name) =>
    [name, Object.fromEntries((result[0]?.[name] || []).filter((row: { _id?: string }) => row._id).map((row: { _id: string; count: number }) => [row._id, row.count]))]));
  return { seekers: result[0]?.rows || [], counts, pagination: {
    total, page: bounds.page, limit: bounds.limit, totalPages: Math.ceil(total / bounds.limit),
  } };
};

export const updateSeekerService = async (
  id: string,
  seekerData: Partial<ISeeker>,
): Promise<ISeeker | null> => {
  return await Seeker.findByIdAndUpdate(
    id,
    { ...seekerData },
    { returnDocument: "after", runValidators: true },
  ).populate("userId", "name email image role phoneNumber");
};

export const updateSeekerByUserIdService = async (
  userId: string,
  seekerData: Partial<ISeeker>,
): Promise<ISeeker | null> => {
  if (seekerData.resume?.resumeLink) await assertOwnedResume(seekerData.resume.resumeLink, userId);
  const { privacy, preferences, ...fields } = seekerData;
  if (privacy?.openToOffers) await Seeker.updateOne({ userId: new Types.ObjectId(userId), "privacy.openToOffers": { $ne: true } }, { $set: { talentId: newTalentId() } }, { timestamps: false });
  if (preferences) {
    const saved = await Seeker.findOne({ userId: new Types.ObjectId(userId) }).select("preferences").lean();
    assertSalaryRange({ ...saved?.preferences, ...preferences });
  }
  if (privacy?.hiddenFrom?.length && await Company.countDocuments({ _id: { $in: privacy.hiddenFrom } }) !== privacy.hiddenFrom.length)
    throw new AppError("One of these companies is no longer on JobHub. Reload the page and try again", 409);
  // Set nested settings one by one: a client that sends a single switch must not reset the others.
  const changes: Record<string, unknown> = { ...fields };
  const removeResume = !!fields.resume && !hasResume(fields.resume);
  if (removeResume) delete changes.resume;
  for (const [group, values] of Object.entries({ privacy, preferences }))
    for (const [key, value] of Object.entries(values || {})) changes[`${group}.${key}`] = value;
  return await Seeker.findOneAndUpdate(
    { userId: new Types.ObjectId(userId) },
    { $set: changes, ...(removeResume ? { $unset: { resume: 1 } } : {}) },
    { returnDocument: "after", runValidators: true },
  );
};

export const addActivityLogService = async (
  userId: string,
  activityTitle: string,
) => {
  const log = new ActivityLog({
    userId: new Types.ObjectId(userId),
    activityTitle,
    date: new Date(),
  });
  return await log.save();
};

export const getActivityLogsService = async (userId: string) => {
  return await ActivityLog.find({ userId: new Types.ObjectId(userId) })
    .sort({ date: -1 })
    .limit(5)
    .lean();
};
