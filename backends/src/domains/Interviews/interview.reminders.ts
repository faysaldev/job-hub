import Interview from "./interviews.model";
import { createNotification } from "../Notifications/notifications.service";
import { describeSlot } from "./interview.text";

const HOUR = 3600_000;
/** Scheduled: a reminder a day before and an hour before, to both people. Each is claimed first, so several servers send it once. */
export const sendInterviewReminders = async (now = new Date()) => {
  const upcoming = await Interview.find({ status: "scheduled", startAt: { $gt: now, $lte: new Date(now.getTime() + 24 * HOUR) } })
    .select("+reminded").populate<{ job_id: { title?: string } | null }>("job_id", "title").sort({ startAt: 1 }).limit(1000).lean();
  let sent = 0;
  for (const interview of upcoming) {
    const start = interview.startAt!.getTime(), soon = start - now.getTime() <= HOUR;
    // Booked or moved after this reminder was due: the confirmation just said the same thing.
    if (interview.updatedAt.getTime() > start - (soon ? 1 : 24) * HOUR) continue;
    const key = `${start}:${soon ? "hour" : "day"}`;
    if (interview.reminded?.includes(key)) continue;
    const claimed = await Interview.updateOne({ _id: interview._id, status: "scheduled", startAt: interview.startAt, reminded: { $ne: key } },
      { $addToSet: { reminded: key } }, { timestamps: false });
    if (!claimed.modifiedCount) continue;
    const title = `${soon ? "Interview starting soon" : "Interview within a day"}: ${interview.job_id?.title || "JobHub"}`;
    const notices = [[interview.interviewee, interview.interviewer, "/job-seeker/interviews"], [interview.interviewer, interview.interviewee, "/recruiter/interviews"]] as const;
    await Promise.all(notices.map(([receiver, sender, link]) => createNotification({ title, link, sender, receiver,
      email: { body: `A reminder about your interview.\n\n${describeSlot(interview)}` } }).catch((error) => console.error("Interview reminder failed", error))));
    sent++;
  }
  return sent;
};
