import mongoose, { Schema, Types } from "mongoose";
export type OfferStatus = "sent" | "accepted" | "declined" | "expired" | "withdrawn";
export const PAY_PERIODS = ["hourly", "daily", "weekly", "monthly", "yearly"] as const;
/** An employer's offer to talk, sent to someone whose name it does not know until they accept. */
export interface ITalentOffer { _id: Types.ObjectId; companyId: Types.ObjectId; sentBy: Types.ObjectId; seekerId: Types.ObjectId; userId: Types.ObjectId; jobId?: Types.ObjectId;
  title: string; salaryMin: number; salaryMax: number; currency: string; period: typeof PAY_PERIODS[number]; message: string; status: OfferStatus;
  /** What the employer saw when it wrote, so later profile changes are not revealed through an old offer. */ seen: { designation?: string; skills: string[] };
  expiresAt: Date; answeredAt?: Date; createdAt: Date; updatedAt: Date }
const id = (ref: string) => ({ type: Schema.Types.ObjectId, ref, required: true });
const schema = new Schema<ITalentOffer>({
  companyId: id("Company"), sentBy: id("User"), seekerId: id("Seeker"), userId: id("User"), jobId: { type: Schema.Types.ObjectId, ref: "Job" },
  title: { type: String, required: true, maxlength: 120 }, salaryMin: { type: Number, required: true, min: 1 }, salaryMax: { type: Number, required: true, min: 1 },
  currency: { type: String, required: true, maxlength: 3 }, period: { type: String, enum: PAY_PERIODS, required: true }, message: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ["sent", "accepted", "declined", "expired", "withdrawn"], default: "sent" },
  seen: { _id: false, type: { designation: String, skills: [String] }, required: true }, expiresAt: { type: Date, required: true }, answeredAt: Date,
}, { timestamps: true });
schema.index({ companyId: 1, seekerId: 1 }, { unique: true, partialFilterExpression: { status: "sent" } });
schema.index({ companyId: 1, createdAt: -1 });
schema.index({ userId: 1, status: 1, createdAt: -1 });
schema.index({ status: 1, expiresAt: 1 });
export default mongoose.model<ITalentOffer>("TalentOffer", schema);
