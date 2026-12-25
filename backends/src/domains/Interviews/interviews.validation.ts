import { z } from "zod";
import { Types } from "mongoose";
const id = z.string().refine(Types.ObjectId.isValid, "Invalid ID");
export const scheduleValidation = z.object({
  application_id: id, job_id: id, interviewee: id, interviewer: id.optional(),
  date: z.coerce.date(),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm 24-hour time"),
  end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm 24-hour time"),
  timeZone: z.string().trim().min(2).max(64).optional(),
  meet_link: z.string().url().max(2048).refine(v => v.startsWith("https://"), "Meeting link must use HTTPS").optional().or(z.literal("")),
  type: z.enum(["video", "audio", "in-person"]).default("video"),
  note: z.string().trim().max(3000).optional(),
  round: z.enum(["first", "second", "final"]).optional(),
});
export const statusValidation = z.object({ status: z.enum(["scheduled", "completed", "cancelled"]) });
export const rescheduleValidation = z.object({
  date: z.coerce.date(), start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timeZone: z.string().trim().min(2).max(64).optional(),
  meet_link: z.string().url().max(2048).refine(v => v.startsWith("https://"), "Meeting link must use HTTPS").optional().or(z.literal("")),
  interviewer: id.optional(),
});
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm 24-hour time");
export const inviteValidation = z.object({
  application_id: id, interviewer: id.optional(),
  durationMinutes: z.number().int().min(15).max(240),
  windows: z.array(z.object({ date: z.coerce.date(), start_time: time, end_time: time })
    .refine((window) => window.end_time > window.start_time, { path: ["end_time"], message: "The end must be after the start" })).min(1).max(14),
  timeZone: z.string().trim().min(2).max(64),
  meet_link: scheduleValidation.shape.meet_link, type: scheduleValidation.shape.type, note: scheduleValidation.shape.note, round: scheduleValidation.shape.round,
});
export const bookValidation = z.object({ startAt: z.coerce.date() });
export const hireValidation = z.object({ jobId: id, applicantId: id });

export const scorecardValidation = z.object({
  overall: z.number().int().min(1).max(5),
  recommendation: z.enum(["strong_yes", "yes", "unsure", "no", "strong_no"]),
  criteria: z.array(z.object({ label: z.string().trim().min(1).max(100), score: z.number().int().min(1).max(5) })).max(12),
  feedback: z.string().trim().max(3000).optional(),
});
