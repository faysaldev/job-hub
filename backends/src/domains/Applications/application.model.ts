import mongoose, { Schema, Types } from "mongoose";

/** How long the job lasts. `trialMonths` 0 means there is no trial time. */
export const OFFER_CONTRACTS = ["permanent", "6-months", "12-months", "24-months", "project"] as const;
const applicationSchema = new Schema(
  {
    cover_letter: {
      type: String,
      trim: true,
      minlength: 30,
    },
    resume_url: {
      type: String,
      required: true,
    },
    applicant: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    job_id: {
      type: Types.ObjectId,
      ref: "Job",
      required: true,
    },
    status: {
      type: String,
      enum: ["applied", "under_review", "shortlisted", "interview", "offer", "rejected", "hired"],
      default: "applied",
    },
    paid_amount: { type: Number, default: 0, min: 0 },
    boostPaymentStatus: { type: String, enum: ["none", "pending", "paid", "refunded"], default: "none" },
    stripeCheckoutSessionId: { type: String },
    boostCheckoutAttemptId: { type: String },
    boostCheckoutLockUntil: { type: Date },
    boostPaymentIntentId: { type: String },
    boostPriority: { type: Number, default: 0, enum: [0, 1] },
    boostPriceCents: { type: Number, min: 0 },
    isWithdrawn: { type: Boolean, default: false },
    withdrawnAt: { type: Date },
    stageHistory: [{ from: { type: String }, to: { type: String, required: true },
      actorId: { type: Types.ObjectId, ref: "User" }, at: { type: Date, default: Date.now }, note: { type: String, maxlength: 2000 } }],
    internalNotes: [{ text: { type: String, trim: true, required: true, maxlength: 3000 },
      authorId: { type: Types.ObjectId, ref: "User", required: true }, createdAt: { type: Date, default: Date.now } }],
    offer: {
      salary: { type: Number, min: 0 }, currency: { type: String, uppercase: true, maxlength: 3 },
      period: { type: String, enum: ["hourly", "daily", "weekly", "monthly", "yearly"] }, startDate: Date,
      contract: { type: String, enum: OFFER_CONTRACTS }, trialMonths: { type: Number, min: 0, max: 12 }, terms: { type: String, maxlength: 2000 },
      letter: { type: { _id: false, assetId: { type: Types.ObjectId, ref: "Asset", required: true }, name: { type: String, required: true }, size: { type: Number, required: true } }, default: undefined },
      message: { type: String, maxlength: 4000 }, expiresAt: Date,
      status: { type: String, enum: ["sent", "accepted", "declined", "expired"] },
      sentBy: { type: Types.ObjectId, ref: "User" }, sentAt: Date, respondedAt: Date,
    },
    /** Copied from the job at the time of applying. `passed` and `screeningFlagged` are the employer's view:
     * left out of every query unless asked for, so candidates never see them. */
    screeningAnswers: { type: [{ _id: false, questionId: { type: Types.ObjectId, required: true }, question: { type: String, required: true },
      type: { type: String, required: true }, answer: { type: Schema.Types.Mixed, required: true },
      passed: { type: Boolean, select: false } }], default: undefined },
    screeningFlagged: { type: Boolean, select: false },
    /** First time the hiring team opened it or acted on it. The candidate can see this. */
    viewedAt: Date,
    /** Whose link brought the candidate. The hiring team sees the name; the candidate and referrer see no IDs. */
    referral: { type: { _id: false, linkId: { type: Types.ObjectId, ref: "ReferralLink" }, referrerId: { type: Types.ObjectId, ref: "User" } }, default: undefined, select: false },
    /** Sent with a rejection; the candidate can read it. */
    employer_message: { type: String, trim: true, maxlength: 4000 },
    /** Why, for the hiring team only. */
    rejection_note: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

applicationSchema.index({ job_id: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ applicant: 1, createdAt: -1 });
applicationSchema.index({ resume_url: 1, isWithdrawn: 1, job_id: 1 });
applicationSchema.index({ job_id: 1, boostPriority: -1, createdAt: -1 });
applicationSchema.index({ job_id: 1, status: 1, createdAt: -1 });
applicationSchema.index({ job_id: 1, screeningFlagged: 1, createdAt: -1 });
applicationSchema.index({ applicant: 1, status: 1, createdAt: -1 });
applicationSchema.index({ "referral.referrerId": 1 }, { sparse: true });
applicationSchema.index({ stripeCheckoutSessionId: 1 }, { sparse: true });
const Application = mongoose.model("Application", applicationSchema);

export default Application;
