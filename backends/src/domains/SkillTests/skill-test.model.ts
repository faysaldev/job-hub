import mongoose, { Schema, Types } from "mongoose";

export interface TestQuestion { text: string; options: string[]; correct: number }
export interface ISkillTest {
  _id: Types.ObjectId; scope: "site" | "company"; companyId?: Types.ObjectId; createdBy: Types.ObjectId; title: string; skill: string; description?: string;
  questions: TestQuestion[]; questionsPerAttempt?: number; timeLimitMinutes: number; passPercent: number; status: "draft" | "published" | "archived"; createdAt: Date; updatedAt: Date;
}
/** A sitting of one test. It keeps its own copy of the questions, so editing the test never changes a result. */
export interface ITestAttempt {
  _id: Types.ObjectId; testId: Types.ObjectId; userId: Types.ObjectId; companyId?: Types.ObjectId; applicationId?: Types.ObjectId; sentBy?: Types.ObjectId;
  title: string; skill: string; status: "invited" | "active" | "submitted" | "expired"; open?: true; questions: TestQuestion[]; answers?: (number | null)[];
  timeLimitMinutes: number; passPercent: number; expiresAt?: Date; startedAt?: Date; dueAt?: Date; submittedAt?: Date; score?: number; passed?: boolean; createdAt: Date;
}
// The right answer is left out of every query unless asked for.
const question = { _id: false, text: { type: String, required: true, maxlength: 1000 }, options: { type: [String], required: true }, correct: { type: Number, required: true, min: 0, select: false } };
const limits = { timeLimitMinutes: { type: Number, required: true, min: 5, max: 120 }, passPercent: { type: Number, required: true, min: 10, max: 100 } };
const names = { title: { type: String, required: true, maxlength: 120 }, skill: { type: String, required: true, maxlength: 60 } };
const testSchema = new Schema<ISkillTest>({
  scope: { type: String, enum: ["site", "company"], required: true },
  companyId: { type: Schema.Types.ObjectId, ref: "Company" }, createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  ...names, description: { type: String, maxlength: 1000 }, questions: [question], questionsPerAttempt: { type: Number, min: 1 }, ...limits,
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft" },
}, { timestamps: true });
testSchema.index({ scope: 1, status: 1, title: 1 });
testSchema.index({ companyId: 1, status: 1, createdAt: -1 });

const attemptSchema = new Schema<ITestAttempt>({
  testId: { type: Schema.Types.ObjectId, ref: "SkillTest", required: true }, userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  companyId: { type: Schema.Types.ObjectId, ref: "Company" }, applicationId: { type: Schema.Types.ObjectId, ref: "Application" },
  sentBy: { type: Schema.Types.ObjectId, ref: "User" }, ...names,
  status: { type: String, enum: ["invited", "active", "submitted", "expired"], required: true },
  /** Set while a badge test is being taken, so a second tab continues the same sitting. */
  open: { type: Boolean }, questions: [question], answers: { type: [Schema.Types.Mixed], default: undefined, select: false } as never, ...limits,
  expiresAt: Date, startedAt: Date, dueAt: Date, submittedAt: Date, score: Number, passed: Boolean,
}, { timestamps: true });
attemptSchema.index({ testId: 1, userId: 1 }, { unique: true, partialFilterExpression: { open: true }, name: "one_open_attempt" });
attemptSchema.index({ testId: 1, applicationId: 1 }, { unique: true, partialFilterExpression: { applicationId: { $type: "objectId" } }, name: "one_per_application" });
attemptSchema.index({ userId: 1, createdAt: -1 });
attemptSchema.index({ applicationId: 1 });
attemptSchema.index({ companyId: 1, createdAt: -1 });
attemptSchema.index({ status: 1, dueAt: 1 });
attemptSchema.index({ status: 1, expiresAt: 1 });
export const TestAttempt = mongoose.model<ITestAttempt>("SkillTestAttempt", attemptSchema);
export default mongoose.model<ISkillTest>("SkillTest", testSchema);
