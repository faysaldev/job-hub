import mongoose, { Schema, Types } from "mongoose";
/** One person's link to one job. */
export interface IReferralLink { _id: Types.ObjectId; code: string; jobId: Types.ObjectId; referrerId: Types.ObjectId; clicks: number; createdAt: Date }
const schema = new Schema<IReferralLink>({
  code: { type: String, required: true, unique: true }, jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
  referrerId: { type: Schema.Types.ObjectId, ref: "User", required: true }, clicks: { type: Number, default: 0 },
}, { timestamps: true });
schema.index({ jobId: 1, referrerId: 1 }, { unique: true });
schema.index({ referrerId: 1, createdAt: -1 });
export default mongoose.model<IReferralLink>("ReferralLink", schema);
