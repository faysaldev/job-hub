import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInterview extends Document {
  application_id: Types.ObjectId;
  job_id: Types.ObjectId;
  interviewer: Types.ObjectId;
  interviewee: Types.ObjectId;
  date: Date;
  start_time: string; // e.g., "10:00 AM"
  end_time: string; // 24-hour local wall clock HH:mm
  timeZone?: string;
  startAt?: Date;
  endAt?: Date;
  meet_link?: string;
  type: "video" | "audio" | "in-person";
  status: "scheduled" | "completed" | "cancelled";
  note?: string;
  /** Which talk it is in the row. */ round?: "first" | "second" | "final";
  scorecard?: { overall: number; recommendation: "strong_yes" | "yes" | "unsure" | "no" | "strong_no";
    criteria: Array<{ label: string; score: number }>; feedback?: string; submittedAt?: Date; submittedBy?: Types.ObjectId };
  /** Rises with every new time, so a calendar app knows which file is newer. */
  sequence?: number;
  /** Reminders already sent, by start time. */
  reminded?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const interviewSchema = new Schema<IInterview>(
  {
    application_id: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    job_id: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    interviewer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    interviewee: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    start_time: {
      type: String,
      required: true,
    },
    end_time: {
      type: String,
      required: true,
    },
    timeZone: { type: String, trim: true, default: "UTC", maxlength: 64 },
    startAt: { type: Date },
    endAt: { type: Date },
    meet_link: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ["video", "audio", "in-person"],
      default: "video",
    },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled",
    },
    note: { type: String, trim: true },
    round: { type: String, enum: ["first", "second", "final"] },
    sequence: { type: Number, default: 0 },
    reminded: { type: [String], default: undefined, select: false },
    scorecard: {
      overall: { type: Number, min: 1, max: 5 },
      recommendation: { type: String, enum: ["strong_yes", "yes", "unsure", "no", "strong_no"] },
      criteria: [{ label: { type: String, trim: true, maxlength: 100 }, score: { type: Number, min: 1, max: 5 } }],
      feedback: { type: String, maxlength: 3000 },
      submittedAt: Date, submittedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
  },
  { timestamps: true }
);

// Indexes for performance
interviewSchema.index({ application_id: 1 });
// Prevent two identical pending slots for an interviewer under concurrent requests.
interviewSchema.index({ interviewer: 1, startAt: 1 }, { unique: true,
  partialFilterExpression: { status: "scheduled", startAt: { $type: "date" } } });
interviewSchema.index({ interviewer: 1, startAt: 1, endAt: 1 });
interviewSchema.index({ interviewer: 1, date: 1 });
interviewSchema.index({ interviewee: 1, date: 1 });
interviewSchema.index({ interviewee: 1, startAt: 1 });
interviewSchema.index({ status: 1, startAt: 1 });

const Interview = mongoose.model<IInterview>("Interview", interviewSchema);

export default Interview;
