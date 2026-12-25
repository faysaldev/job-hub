import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId, escapeRegex } from "../../lib/query";
import { skillPatterns } from "../../lib/skills";
import Application from "../Applications/application.model";
import { currentEntitlement, requireMonthlyAllowance, startOfMonth, withCompanyQuotaLock } from "../Billing/billing.entitlements";
import { activeOwnerFilter, companyForActor, jobForActor } from "../Company/company.access";
import CompanyMember from "../Company/company.member.model";
import Company, { ICompany } from "../Company/company.model";
import Job, { IJob } from "../Jobs/job.model";
import { jobOwnerFilter, publicJobFilter } from "../Jobs/job.lifecycle";
import { matchScore } from "../Matching/match.score";
import { tryPostChat } from "../Messages/message.post";
import { createNotification } from "../Notifications/notifications.service";
import Seeker, { ISeeker } from "../Seeker/seeker.model";
import User from "../User/user.model";
import { safeHeadline, sameEmployer } from "./talent.anonymous";
import TalentOffer, { ITalentOffer } from "./talent.model";
import type { OfferInput, TalentQuery } from "./talent.validation";

const DAY = 86_400_000, OFFER_DAYS = 14;
/** After a "no", or no answer, the same company waits before asking again. */
const WAIT_DAYS = 90, POOL = 1000;
const activeSeeker = { role: "seeker" as const, isDeleted: { $ne: true }, suspendedAt: { $exists: false }, isEmailVerified: true };
const FIELDS = "+talentId userId designation skills experienceLevel totalExperience userLocation availability jobType badges.skill preferences workExperiences.companyName";
type Pooled = ISeeker & { talentId: string };

/** People this company may write to: open to offers, not already in contact, not blocked either way, and never their own employer. */
const reachable = async (company: ICompany, actorId: string, filter: Record<string, unknown>) => {
  const members = await CompanyMember.distinct("userId", { companyId: company._id, status: "active" });
  const team = [company.userId, new Types.ObjectId(actorId), ...members.filter(Boolean)] as Types.ObjectId[];
  const [applicants, blocked, asked] = await Promise.all([
    Job.distinct("_id", jobOwnerFilter(company)).then((jobs) => Application.distinct("applicant", { job_id: { $in: jobs }, isWithdrawn: { $ne: true } })),
    User.distinct("blockedUsers", { _id: { $in: team } }),
    TalentOffer.distinct("userId", { companyId: company._id, $or: [{ status: { $in: ["sent", "accepted"] } }, { createdAt: { $gt: new Date(Date.now() - WAIT_DAYS * DAY) } }] }),
  ]);
  const seekers = await Seeker.find({ $and: [{ "privacy.openToOffers": true, "privacy.hiddenFrom": { $ne: company._id }, talentId: { $exists: true }, "skills.0": { $exists: true }, userId: { $nin: [...applicants, ...blocked, ...asked] } }, filter] })
    .select(FIELDS).sort({ updatedAt: -1, _id: -1 }).limit(POOL).lean<Pooled[]>();
  const people = new Map((await User.find({ _id: { $in: seekers.map((row) => row.userId) }, ...activeSeeker, blockedUsers: { $nin: team } }).select("name").lean()).map((user) => [String(user._id), user.name || ""]));
  return seekers.filter((row) => people.has(String(row.userId)) && !row.workExperiences?.some((work) => sameEmployer(work.companyName, company.companyName)))
    .map((seeker) => ({ seeker, headline: safeHeadline(seeker.designation, people.get(String(seeker.userId))!, (seeker.workExperiences || []).map((work) => work.companyName)) }));
};
const sentThisMonth = (companyId: Types.ObjectId) => TalentOffer.countDocuments({ companyId, createdAt: { $gte: startOfMonth() } });

/** Skills and wishes only. No name, photo, employer, or any ID that also appears elsewhere on the site. */
export const talentPool = async (actorId: string, query: TalentQuery) => {
  const { company } = await companyForActor(actorId, "applications");
  const job = query.jobId ? (await jobForActor(query.jobId, actorId, "applications")).job : undefined;
  const found = await reachable(company, actorId, { ...(query.skill ? { skills: { $in: skillPatterns(query.skill) } } : {}),
    ...(query.location ? { userLocation: new RegExp(escapeRegex(query.location), "i") } : {}), ...(query.experienceLevel ? { experienceLevel: query.experienceLevel } : {}) });
  const people = found.map(({ seeker, headline }) => ({ seeker, headline, match: job ? matchScore(job as IJob, seeker) : null }));
  if (job) people.sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));
  const { page, limit } = query;
  const [{ entitlement }, used] = await Promise.all([currentEntitlement(String(company._id)), sentThisMonth(company._id)]);
  return { plan: { limit: entitlement.limits.talentOffers, used }, pagination: { page, limit, total: people.length, totalPages: Math.ceil(people.length / limit) },
    people: people.slice((page - 1) * limit, page * limit).map(({ seeker, headline, match }) => ({ talentId: seeker.talentId, designation: headline, skills: seeker.skills, experienceLevel: seeker.experienceLevel,
      totalExperience: seeker.totalExperience, userLocation: seeker.userLocation, availability: seeker.availability, jobType: seeker.jobType, badges: (seeker.badges || []).map((badge) => badge.skill),
      expectedPay: seeker.preferences?.expectedSalaryMin ? { min: seeker.preferences.expectedSalaryMin, max: seeker.preferences.expectedSalaryMax, currency: seeker.preferences.expectedSalaryCurrency || "USD" } : undefined,
      ...(match ? { match } : {}) })) };
};

export const payText = (offer: Pick<ITalentOffer, "salaryMin" | "salaryMax" | "currency" | "period">) => {
  const amount = (value: number) => value.toLocaleString("en-US");
  return `${offer.currency} ${offer.salaryMin === offer.salaryMax ? amount(offer.salaryMin) : `${amount(offer.salaryMin)}–${amount(offer.salaryMax)}`} ${offer.period}`;
};
export const sendOffer = async (actorId: string, input: OfferInput) => {
  const { company } = await companyForActor(actorId, "applications");
  const { talentId, jobId, ...fields } = input;
  if (jobId) {
    const { job } = await jobForActor(jobId, actorId, "applications");
    if (!(await Job.exists({ _id: job._id, ...publicJobFilter() }))) throw new AppError("Choose a job that is open", 409);
  }
  const [target] = await reachable(company, actorId, { talentId });
  // The same answer for every reason: which one it was would say something about the person.
  if (!target) throw new AppError("This person is no longer available for offers", 404);
  let offer: ITalentOffer;
  try {
    offer = await withCompanyQuotaLock(String(company._id), async (session) => {
      await requireMonthlyAllowance(String(company._id), "talentOffers", await sentThisMonth(company._id).session(session));
      if (await TalentOffer.exists({ companyId: company._id, seekerId: target.seeker._id, status: { $in: ["sent", "accepted"] } }).session(session)) throw new AppError("You already sent this person an offer", 409);
      const [created] = await TalentOffer.create([{ ...fields, jobId, companyId: company._id, sentBy: actorId, seekerId: target.seeker._id, userId: target.seeker.userId,
        seen: { designation: target.headline, skills: target.seeker.skills.slice(0, 30) }, expiresAt: new Date(Date.now() + OFFER_DAYS * DAY) }], { session });
      return created;
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw new AppError("You already sent this person an offer", 409);
    throw error;
  }
  await createNotification({ title: `${company.companyName || "An employer"} wants to talk: ${offer.title}, ${payText(offer)}`, link: "/job-seeker/offers", sender: actorId, receiver: offer.userId, dedupeKey: `talent:${offer._id}:sent`,
    email: { body: `${company.companyName || "An employer"} would like to talk to you about "${offer.title}".\n\nPay: ${payText(offer)}\n\nThey do not know who you are. Your name and email are shared only if you accept. You have ${OFFER_DAYS} days to answer.` } })
    .catch((error) => console.error("Offer notice failed", error));
  return { _id: offer._id, status: offer.status, expiresAt: offer.expiresAt };
};
/** What the company sees. The person's details are added only after they accept. */
export const companyOffers = async (actorId: string) => {
  const { company } = await companyForActor(actorId, "applications");
  const offers = await TalentOffer.find({ companyId: company._id }).sort({ createdAt: -1 }).limit(200).populate("jobId", "title").lean();
  const accepted = offers.filter((offer) => offer.status === "accepted");
  const [users, profiles, applied] = await Promise.all([User.find({ _id: { $in: accepted.map((offer) => offer.userId) }, isDeleted: { $ne: true } }).select("name email image").lean(),
    Seeker.find({ _id: { $in: accepted.map((offer) => offer.seekerId) }, "privacy.profileVisibility": "public" }).select("_id").lean(), sentThisMonth(company._id)]);
  const userById = new Map(users.map((user) => [String(user._id), user])), visible = new Set(profiles.map((profile) => String(profile._id)));
  const { entitlement } = await currentEntitlement(String(company._id));
  return { plan: { limit: entitlement.limits.talentOffers, used: applied }, offers: offers.map(({ userId, seekerId, sentBy: _sentBy, companyId: _companyId, ...offer }) => {
    const status = offer.status === "sent" && offer.expiresAt <= new Date() ? "expired" : offer.status;
    if (offer.status !== "accepted") return { ...offer, status };
    const user = userById.get(String(userId));
    return { ...offer, person: user ? { _id: user._id, name: user.name, email: user.email, image: user.image, ...(visible.has(String(seekerId)) ? { profileId: seekerId } : {}) } : { name: "Former member" } };
  }) };
};
export const myOffers = async (userId: string) => {
  const offers = await TalentOffer.find({ userId, status: { $ne: "withdrawn" } }).select("-sentBy -seekerId -userId -seen").sort({ createdAt: -1 }).limit(200)
    .populate("companyId", "companyName companyLogo reviewStats").populate("jobId", "title type location locationType").lean();
  return offers.map((offer) => ({ ...offer, status: offer.status === "sent" && offer.expiresAt <= new Date() ? "expired" : offer.status }));
};
export const answerOffer = async (userId: string, offerId: string, answer: "accept" | "decline") => {
  const filter = { _id: assertId(offerId, "offer ID"), userId, status: "sent" as const, expiresAt: { $gt: new Date() } };
  const waiting = await TalentOffer.findOne(filter).lean();
  if (!waiting) throw new AppError("This offer is no longer open", 409);
  const company = await Company.findById(waiting.companyId).select("companyName userId").lean();
  if (answer === "accept" && (!company || !(await User.exists({ _id: company.userId, ...activeOwnerFilter })))) throw new AppError("This company is no longer on JobHub", 409);
  const offer = await TalentOffer.findOneAndUpdate(filter, { $set: { status: answer === "accept" ? "accepted" : "declined", answeredAt: new Date() } }, { returnDocument: "after" }).lean();
  if (!offer) throw new AppError("This offer is no longer open", 409);
  // The person who wrote may have left the team since.
  const onTeam = company && (String(company.userId) === String(offer.sentBy) || await CompanyMember.exists({ companyId: company._id, userId: offer.sentBy, status: "active" }));
  const contact = String(onTeam ? offer.sentBy : company?.userId || offer.sentBy);
  if (answer === "decline") {
    // Sent as the receiver's own notice: a sender would show who declined.
    await createNotification({ title: `Someone declined your offer to talk: ${offer.title}`, link: "/recruiter/talent", sender: contact, receiver: contact, dedupeKey: `talent:${offer._id}:answer` }).catch((error) => console.error("Offer notice failed", error));
    return { _id: offer._id, status: offer.status };
  }
  await tryPostChat(userId, contact, `I'm interested in talking about "${offer.title}" (${payText(offer)}).`);
  const person = await User.findById(userId).select("name").lean();
  await createNotification({ title: `${person?.name || "A candidate"} accepted your offer to talk: ${offer.title}`, link: "/recruiter/talent", sender: userId, receiver: contact, dedupeKey: `talent:${offer._id}:answer`,
    email: { body: `${person?.name || "The candidate"} accepted your offer to talk about "${offer.title}". Their name and email are now on your offers page, and a chat is open.` } }).catch((error) => console.error("Offer notice failed", error));
  return { _id: offer._id, status: offer.status };
};
export const withdrawOffer = async (actorId: string, offerId: string) => {
  const { company } = await companyForActor(actorId, "applications");
  const offer = await TalentOffer.findOneAndUpdate({ _id: assertId(offerId, "offer ID"), companyId: company._id, status: "sent" }, { $set: { status: "withdrawn" } }, { returnDocument: "after" }).lean();
  if (!offer) throw new AppError("Only an offer without an answer can be withdrawn", 409);
  return { _id: offer._id, status: offer.status };
};
/** Scheduled. Reading already treats a late offer as expired; this frees the pair for a later one. */
export const expireOffers = async (now = new Date()) =>
  (await TalentOffer.updateMany({ status: "sent", expiresAt: { $lte: now } }, { $set: { status: "expired" } })).modifiedCount;
