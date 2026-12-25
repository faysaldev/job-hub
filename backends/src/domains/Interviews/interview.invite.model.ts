import mongoose, { Schema, Types } from "mongoose";
import type { InterviewSlot } from "./interviews.slot";

export type InviteSlot = Pick<InterviewSlot, "date" | "startAt" | "endAt" | "start_time" | "end_time">;
/** Times a candidate may choose from. Becomes an ordinary interview once one is picked. */
export interface IInterviewInvite {
  _id: Types.ObjectId; application_id: Types.ObjectId; job_id: Types.ObjectId; companyId: Types.ObjectId;
  interviewer: Types.ObjectId; interviewee: Types.ObjectId; createdBy: Types.ObjectId; durationMinutes: number;
  type: "video" | "audio" | "in-person"; meet_link?: string; note?: string; round?: "first" | "second" | "final"; timeZone: string; slots: InviteSlot[];
  status: "open" | "booked" | "cancelled" | "expired"; expiresAt: Date; interview_id?: Types.ObjectId; createdAt: Date; updatedAt: Date;
}
const person = { type: Schema.Types.ObjectId, ref: "User", required: true };
const schema = new Schema<IInterviewInvite>({
  application_id: { type: Schema.Types.ObjectId, ref: "Application", required: true },
  job_id: { type: Schema.Types.ObjectId, ref: "Job", required: true },
  companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true },
  interviewer: person, interviewee: person, createdBy: person,
  durationMinutes: { type: Number, required: true, min: 15, max: 480 },
  type: { type: String, enum: ["video", "audio", "in-person"], default: "video" },
  meet_link: String, note: { type: String, maxlength: 3000 }, round: { type: String, enum: ["first", "second", "final"] }, timeZone: { type: String, required: true, maxlength: 64 },
  slots: [{ _id: false, date: { type: Date, required: true }, startAt: { type: Date, required: true }, endAt: { type: Date, required: true },
    start_time: { type: String, required: true }, end_time: { type: String, required: true } }],
  status: { type: String, enum: ["open", "booked", "cancelled", "expired"], default: "open" },
  expiresAt: { type: Date, required: true },
  interview_id: { type: Schema.Types.ObjectId, ref: "Interview" },
}, { timestamps: true });
schema.index({ application_id: 1 }, { unique: true, partialFilterExpression: { status: "open" }, name: "one_open_invite" });
schema.index({ interviewee: 1, status: 1, createdAt: -1 });
schema.index({ companyId: 1, status: 1, createdAt: -1 });
schema.index({ status: 1, expiresAt: 1 });
schema.index({ interview_id: 1 }, { sparse: true });
export default mongoose.model<IInterviewInvite>("InterviewInvite", schema);
