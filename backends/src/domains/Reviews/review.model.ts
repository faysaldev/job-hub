import { Schema, Types, model } from "mongoose";

export type ReviewKind = "review" | "interview";
export type ReviewStatus = "pending" | "published" | "rejected";
export const SCORES = ["culture", "pay", "balance", "management", "growth"] as const;
export interface IReview {
  _id: Types.ObjectId;
  companyId: Types.ObjectId;
  /** Never selected by default: employers and visitors must not learn who wrote a review. */
  authorId: Types.ObjectId;
  kind: ReviewKind;
  status: ReviewStatus;
  /** Job title held, or the role interviewed for. */
  role: string;
  // Company review
  rating?: number;
  scores?: Partial<Record<(typeof SCORES)[number], number>>;
  title?: string;
  pros?: string;
  cons?: string;
  recommend?: boolean;
  employment?: "current" | "former";
  // Interview experience
  experience?: "positive" | "neutral" | "negative";
  difficulty?: number;
  outcome?: "offer" | "no_offer" | "withdrew" | "waiting";
  process?: string;
  questions?: string[];
  reply?: { text: string; by?: Types.ObjectId; at: Date };
  moderation?: { reason?: string; reviewedBy?: Types.ObjectId; reviewedAt?: Date; /** Staff ended it: the author cannot send it again. */ closed?: boolean };
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
const score = { type: Number, min: 1, max: 5 };
const reviewSchema = new Schema<IReview>({
  companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, immutable: true },
  authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true, select: false },
  kind: { type: String, enum: ["review", "interview"], required: true, immutable: true },
  status: { type: String, enum: ["pending", "published", "rejected"], default: "pending" },
  role: { type: String, trim: true, required: true, maxlength: 100 },
  rating: score,
  scores: { type: new Schema(Object.fromEntries(SCORES.map((name) => [name, score])), { _id: false }) },
  title: { type: String, trim: true, maxlength: 120 },
  pros: { type: String, trim: true, maxlength: 2000 },
  cons: { type: String, trim: true, maxlength: 2000 },
  recommend: Boolean,
  employment: { type: String, enum: ["current", "former"] },
  experience: { type: String, enum: ["positive", "neutral", "negative"] },
  difficulty: score,
  outcome: { type: String, enum: ["offer", "no_offer", "withdrew", "waiting"] },
  process: { type: String, trim: true, maxlength: 3000 },
  questions: { type: [{ type: String, trim: true, maxlength: 300 }], default: undefined },
  reply: { type: new Schema({ text: { type: String, trim: true, required: true, maxlength: 2000 },
    by: { type: Schema.Types.ObjectId, ref: "User" }, at: { type: Date, required: true } }, { _id: false }) },
  moderation: { type: new Schema({ reason: { type: String, maxlength: 1000 }, reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date, closed: Boolean }, { _id: false }) },
  publishedAt: Date,
}, { timestamps: true, versionKey: false });
// One review and one interview experience per person and company; both can be edited.
reviewSchema.index({ companyId: 1, authorId: 1, kind: 1 }, { unique: true });
reviewSchema.index({ companyId: 1, kind: 1, status: 1, publishedAt: -1 });
reviewSchema.index({ status: 1, createdAt: -1 });
reviewSchema.index({ authorId: 1, createdAt: -1 });
export default model<IReview>("CompanyReview", reviewSchema);
