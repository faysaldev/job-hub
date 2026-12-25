import { ClientSession, Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import Application from "../Applications/application.model";
import { activeOwnerFilter, companyForActor } from "../Company/company.access";
import Company from "../Company/company.model";
import Interview from "../Interviews/interviews.model";
import Job from "../Jobs/job.model";
import { jobOwnerFilter } from "../Jobs/job.lifecycle";
import { createNotification } from "../Notifications/notifications.service";
import { notifyAdmins } from "../Operations/operations.notice";
import User from "../User/user.model";
import Review, { IReview, ReviewKind, SCORES } from "./review.model";
import type { ListReviews, ReviewInput } from "./review.validation";

/** Tells staff that a review is ready to be read. Nothing about the author. */
const waits = async (id: Types.ObjectId, companyId: Types.ObjectId, at: Date) => {
  const company = await Company.findById(companyId).select("companyName").lean().catch(() => null);
  await notifyAdmins(`A new review waits: ${company?.companyName || "a company"}`, "/admin/reviews", `review:${id}:${at.getTime()}`);
};
const publicCompany = async (id: string) => {
  const company = await Company.findById(assertId(id, "company ID")).select("companyName userId").lean();
  if (!company || !(await User.exists({ _id: company.userId, ...activeOwnerFilter }))) throw new AppError("Company not found", 404);
  return company;
};
const round = (value: number | null | undefined) => value == null ? null : Math.round(value * 10) / 10;

/** The rating shown in company lists. Always recounted from published reviews, so it cannot drift. */
export const refreshCompanyRating = async (companyId: Types.ObjectId | string, session?: ClientSession) => {
  const rows = await Review.aggregate<{ _id: ReviewKind; count: number; average: number | null }>([
    { $match: { companyId: new Types.ObjectId(String(companyId)), status: "published" } },
    { $group: { _id: "$kind", count: { $sum: 1 }, average: { $avg: "$rating" } } }]).session(session ?? null);
  const of = (kind: ReviewKind) => rows.find((row) => row._id === kind);
  await Company.updateOne({ _id: companyId }, { $set: { reviewStats: { average: round(of("review")?.average),
    reviews: of("review")?.count || 0, interviews: of("interview")?.count || 0 } } }, { timestamps: false, ...(session ? { session } : {}) });
};

/** Everything about a review except who wrote it and which staff handled it. Dates are shown by month:
 * an exact time could tell a small employer who the author is. */
const publicReview = ({ authorId: _author, moderation: _moderation, status: _status, createdAt, updatedAt: _updated, publishedAt, reply,
  companyId: _company, ...review }: IReview) => ({ ...review, month: (publishedAt || createdAt).toISOString().slice(0, 7),
  ...(reply ? { reply: { text: reply.text, at: reply.at } } : {}) });

export const companyReviews = async (id: string, { kind, sort, page, limit }: ListReviews) => {
  const company = await publicCompany(id);
  const published = { companyId: company._id, status: "published" as const };
  const order: Record<string, 1 | -1> = kind === "review" && sort !== "newest" ? { rating: sort === "highest" ? -1 : 1, publishedAt: -1, _id: -1 } :
    { publishedAt: -1, _id: -1 };
  const [rows, total, reviewRows, interviewRows] = await Promise.all([
    Review.find({ ...published, kind }).sort(order).skip((page - 1) * limit).limit(limit).lean<IReview[]>(),
    Review.countDocuments({ ...published, kind }),
    Review.aggregate([{ $match: { ...published, kind: "review" } }, { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" },
      recommend: { $avg: { $cond: ["$recommend", 1, 0] } }, ratings: { $push: "$rating" },
      ...Object.fromEntries(SCORES.map((name) => [name, { $avg: `$scores.${name}` }])) } }]),
    Review.aggregate([{ $match: { ...published, kind: "interview" } }, { $group: { _id: null, count: { $sum: 1 }, difficulty: { $avg: "$difficulty" },
      positive: { $avg: { $cond: [{ $eq: ["$experience", "positive"] }, 1, 0] } } } }]),
  ]);
  const review = reviewRows[0], interview = interviewRows[0];
  return { reviews: rows.map(publicReview), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, summary: {
    reviews: { count: review?.count || 0, average: round(review?.average),
      recommendPercent: review ? Math.round(review.recommend * 100) : null,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: review?.ratings.filter((value: number) => value === stars).length || 0 })),
      scores: Object.fromEntries(SCORES.map((name) => [name, round(review?.[name])])) },
    interviews: { count: interview?.count || 0, difficulty: round(interview?.difficulty),
      positivePercent: interview ? Math.round(interview.positive * 100) : null } } };
};

export const myReviews = async (userId: string) => Review.find({ authorId: userId }).select("-moderation.reviewedBy -reply.by")
  .populate("companyId", "companyName companyLogo").sort({ createdAt: -1 }).limit(200).lean();

export const createReview = async (userId: string, { companyId, ...input }: ReviewInput & { companyId: string }) => {
  const company = await publicCompany(companyId);
  try {
    const { _id, createdAt } = await Review.create({ ...input, companyId: company._id, authorId: userId });
    void waits(_id, company._id, createdAt);
    return await Review.findById(_id).lean();
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new AppError(input.kind === "review" ? "You have already reviewed this company. Edit your review instead." :
        "You have already shared an interview experience here. Edit it instead.", 409);
    throw error;
  }
};

/** An edited review is checked again before it is shown. The employer answered the old text, so their reply goes. */
export const updateReview = async (userId: string, id: string, { kind, ...input }: ReviewInput) => {
  const updated = await Review.findOneAndUpdate({ _id: assertId(id, "review ID"), authorId: userId, kind, "moderation.closed": { $ne: true } },
    { $set: { ...input, status: "pending" }, $unset: { reply: "", moderation: "", publishedAt: "",
      ...(kind === "review" && !("scores" in input && input.scores) ? { scores: "" } : {}) } },
    { returnDocument: "after", runValidators: true }).lean();
  if (!updated) {
    if (await Review.exists({ _id: id, authorId: userId, "moderation.closed": true })) throw new AppError("This review was closed by our team and cannot be sent again", 409);
    throw new AppError("Review not found", 404);
  }
  await refreshCompanyRating(updated.companyId);
  void waits(updated._id, updated.companyId, updated.updatedAt);
  return updated;
};
export const deleteReview = async (userId: string, id: string) => {
  const deleted = await Review.findOneAndDelete({ _id: assertId(id, "review ID"), authorId: userId }).lean();
  if (!deleted) throw new AppError("Review not found", 404);
  await refreshCompanyRating(deleted.companyId);
  return { deleted: true };
};

export const saveReply = async (actorId: string, id: string, text?: string) => {
  const { company } = await companyForActor(actorId, "company");
  const filter = { _id: assertId(id, "review ID"), companyId: company._id, status: "published" as const };
  const before = await Review.findOne(filter).select("+authorId reply kind").lean();
  const updated = before && await Review.findOneAndUpdate(filter, text ? { $set: { reply: { text, by: actorId, at: new Date() } } } :
    { $unset: { reply: "" } }, { returnDocument: "after", runValidators: true, timestamps: false }).lean<IReview>();
  if (!updated) throw new AppError("Review not found", 404);
  if (text && !before.reply) await createNotification({ title: `${company.companyName || "The company"} replied to your ${before.kind === "review" ? "review" :
    "interview experience"}`, link: "/job-seeker/reviews", sender: company.userId, receiver: before.authorId,
    email: { body: `${company.companyName || "The company"} replied:\n\n${text}` } }).catch((error) => console.error("Review reply notice failed", error));
  return publicReview(updated);
};

/** What JobHub itself knows about the author and this company. For staff only: shown publicly it would narrow
 * down who the author is. */
export const authorEvidence = async (rows: { companyId: unknown; authorId: unknown }[]) => Promise.all(rows.map(async (row) => {
  const company = await Company.findById(row.companyId).select("userId").lean();
  if (!company || !row.authorId) return "none";
  const jobs = await Job.distinct("_id", jobOwnerFilter(company));
  const mine = { applicant: row.authorId as Types.ObjectId, job_id: { $in: jobs } };
  if (await Application.exists({ ...mine, status: "hired" })) return "hired";
  if (await Interview.exists({ interviewee: row.authorId as Types.ObjectId, job_id: { $in: jobs }, status: { $ne: "cancelled" } })) return "interviewed";
  return await Application.exists(mine) ? "applied" : "none";
}));

/** After staff publish or reject a review: tell the author, and tell the employer without naming anyone. */
export const notifyReviewDecision = async (id: string, decision: "published" | "rejected" | "closed", reason: string) => {
  const review = await Review.findById(id).select("+authorId companyId kind").lean();
  const company = review && await Company.findById(review.companyId).select("companyName userId").lean();
  if (!review || !company) return;
  const name = company.companyName || "a company", what = review.kind === "review" ? "review" : "interview experience";
  const notices = [createNotification({ title: `Your ${what} of ${name} was ${decision === "published" ? "published" : "not published"}`,
    link: "/job-seeker/reviews", sender: review.authorId, receiver: review.authorId,
    email: { body: decision === "published" ? `Your ${what} of ${name} is now visible. Your name is not shown.` :
      `Your ${what} of ${name} was not published.\n\nReason: ${reason}${decision === "closed" ? "" : "\n\nYou can edit it and send it again."}` } })];
  // The employer is its own sender here: a sender's name and photo are shown with every notice.
  if (decision === "published") notices.push(createNotification({ title: `New ${what} of ${name}`, link: "/recruiter/reviews",
    sender: company.userId, receiver: company.userId, dedupeKey: `review:${id}:${review.kind}`,
    email: { body: `Someone shared a new ${what} of ${name}. You can read it and reply on JobHub.` } }));
  await Promise.all(notices.map((notice) => notice.catch((error) => console.error("Review notice failed", error))));
};

/** Account erasure: what the person wrote goes, and the ratings follow. */
export const eraseReviewsOf = async (userId: Types.ObjectId) => {
  const companies = await Review.distinct("companyId", { authorId: userId });
  await Review.deleteMany({ authorId: userId });
  await Review.updateMany({ "reply.by": userId }, { $unset: { "reply.by": "" } }, { timestamps: false });
  for (const companyId of companies) await refreshCompanyRating(companyId);
};
