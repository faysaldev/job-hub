import Interview, { IInterview } from "./interviews.model";
import Application from "../Applications/application.model";
import appService from "../Applications/application.services";
import { createNotification } from "../Notifications/notifications.service";
import Job from "../Jobs/job.model";
import { companyForActor, jobForActor } from "../Company/company.access";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { createInterviewSlot } from "./interviews.slot";
import { assertInterviewer } from "./interviews.access";
import { withCalendars } from "./interviews.calendar";
import Invite from "./interview.invite.model";
import { calendarFile, describeSlot, slotText } from "./interview.text";
import { tryPostChat } from "../Messages/message.post";

const accessibleInterview = async (id: string, actor: string, requireAssignee = false) => {
  const interview = await Interview.findById(assertId(id, "interview ID"));
  if (!interview) throw new AppError("Interview not found", 404);
  const { teamRole } = await jobForActor(String(interview.job_id), actor, "interviews");
  if (requireAssignee && String(interview.interviewer) !== actor) throw new AppError("Only the assigned interviewer may submit a scorecard", 403);
  if (teamRole === "interviewer" && !requireAssignee && String(interview.interviewer) !== actor)
    throw new AppError("Only assigned interviewers can update their interviews", 403);
  return interview;
};
const slotFrom = (data: { date: Date | string; start_time: string; end_time: string; timeZone?: string }) => {
  try { return createInterviewSlot(data); }
  catch (error) { throw new AppError(error instanceof Error ? error.message : "Invalid appointment", 400); }
};
const scheduleInterview = async (data: Partial<IInterview>, actor: string) => {
  if (!data.application_id || !data.job_id || !data.interviewee || !data.date || !data.start_time || !data.end_time)
    throw new AppError("Missing interview fields", 400);
  const { job, company } = await jobForActor(String(data.job_id), actor, "jobs");
  const assignee = data.interviewer ? String(data.interviewer) : actor;
  await assertInterviewer(company, assignee);
  const application = await Application.findOne({ _id: data.application_id, job_id: job._id,
    applicant: data.interviewee, isWithdrawn: { $ne: true }, status: { $in: ["under_review", "shortlisted", "interview"] } });
  if (!application) throw new AppError("Screen this candidate before scheduling an interview", 409);
  const slot = slotFrom({ date: data.date, start_time: data.start_time, end_time: data.end_time, timeZone: data.timeZone });
  const candidate = String(application.applicant);
  const interview = await withCalendars([assignee, candidate], async ({ session, checkConflict, checkCandidateConflict }) => {
    await checkConflict(assignee, slot.startAt, slot.endAt);
    await checkCandidateConflict(candidate, slot.startAt, slot.endAt);
    const [created] = await Interview.create([{ ...data, ...slot, application_id: application._id,
      interviewee: application.applicant, job_id: job._id, interviewer: assignee }], { session });
    return created;
  });
  if (application.status !== "interview") {
    try { await appService.updateApplicationStatus(String(application._id), actor, "interview"); }
    catch (error) { await Interview.deleteOne({ _id: interview._id }); throw error; }
  }
  // A fixed time replaces the times the candidate could still choose from.
  await Invite.updateMany({ application_id: application._id, status: "open" }, { $set: { status: "cancelled" } });
  await tryPostChat(actor, candidate, `Your interview for ${job.title} is scheduled: ${slotText(interview)}.`);
  try {
    await createNotification({ title: `Interview scheduled for ${job.title}`, link: "/job-seeker/interviews",
      sender: actor, receiver: String(application.applicant),
      email: { body: `Your interview for "${job.title}" is scheduled.\n\n${describeSlot(interview)}` } });
    if (assignee !== actor) await createNotification({ title: `You are assigned an interview for ${job.title}`,
      link: "/recruiter/interviews", sender: actor, receiver: assignee,
      email: { body: `You are the interviewer for a "${job.title}" candidate.\n\n${describeSlot(interview)}` } });
  } catch (error) { console.error("Failed to send interview notice", error); }
  return interview;
};
const getInterviewsForUser = async (actor: string, role: "interviewer" | "interviewee") => {
  let query: Record<string, unknown> = role === "interviewee" ? { interviewee: actor } : { interviewer: actor };
  if (role === "interviewer") {
    // Team owners/admins/recruiters can see the hiring calendar; interview-only users see assigned sessions.
    // Revoked or removed teammates must not retain access to historical candidate interviews.
    const workspace = await companyForActor(actor, "interviews");
    if (workspace.teamRole !== "interviewer") {
      const jobIds = await Job.distinct("_id", { $or: [
        { companyId: workspace.company._id }, { author: workspace.company.userId }] });
      query = { job_id: { $in: jobIds } };
    } else {
      const ownedJobs = await Job.distinct("_id", { $or: [
        { companyId: workspace.company._id }, { author: workspace.company.userId }] });
      query = { interviewer: actor, job_id: { $in: ownedJobs } };
    }
  }
  const interviews = await Interview.find(query).populate("application_id", "status job_id applicant")
    .populate(role === "interviewee" ? { path: "job_id", select: "title author companyId", populate: { path: "company", select: "companyName companyLogo" } } : { path: "job_id", select: "title" })
    .sort({ date: -1, start_time: -1 }).limit(300).lean();
  // The cap keeps the newest 300; clients still receive them in calendar order.
  interviews.reverse();
  // Scorecards are private hiring feedback; never expose them to candidates.
  if (role === "interviewee") interviews.forEach((interview: any) => { delete interview.scorecard; });
  return Interview.populate(interviews, { path: role === "interviewer" ? "interviewee" : "interviewer",
    select: role === "interviewer" ? "name email image" : "name image" });
};
const updateInterviewStatus = async (id: string, status: "scheduled" | "completed" | "cancelled", actor: string) => {
  const interview = await accessibleInterview(id, actor);
  if (interview.status !== "scheduled" || status === "scheduled")
    throw new AppError("Only scheduled interviews can be completed or cancelled", 409);
  const updated = await Interview.findOneAndUpdate({ _id: interview._id, status: "scheduled" },
    { $set: { status } }, { returnDocument: "after", runValidators: true });
  if (!updated) throw new AppError("Interview was already updated", 409);
  await Invite.updateMany({ interview_id: updated._id, status: "booked" }, { $set: { status: "cancelled" } });
  try {
    await createNotification({ title: `Interview ${status}`, link: "/job-seeker/interviews",
      sender: actor, receiver: updated.interviewee,
      ...(status === "cancelled" ? { email: { body: `An interview was cancelled.\n\n${describeSlot(updated)}` } } : {}) });
    if (status === "cancelled" && String(updated.interviewer) !== actor)
      await createNotification({ title: "Interview cancelled", link: "/recruiter/interviews",
        sender: actor, receiver: updated.interviewer,
        email: { body: `An interview assigned to you was cancelled.\n\n${describeSlot(updated)}` } });
  }
  catch (error) { console.error("Interview status notification failed", error); }
  return updated;
};
const saveScorecard = async (id: string, actor: string, input: { overall: number; recommendation: string;
  criteria: Array<{ label: string; score: number }>; feedback?: string }) => {
  const interview = await accessibleInterview(id, actor, true);
  if (interview.status === "cancelled") throw new AppError("Cannot score a cancelled interview", 409);
  // Rating a talk that is over also closes it.
  const over = (interview.endAt || interview.startAt || interview.date).getTime() < Date.now();
  return Interview.findOneAndUpdate({ _id: interview._id, interviewer: actor, status: { $ne: "cancelled" } },
    { $set: { ...(over ? { status: "completed" } : {}), scorecard: { ...input, submittedAt: new Date(), submittedBy: actor } } }, { returnDocument: "after", runValidators: true });
};
const hireCandidate = async (jobId: string, candidateId: string, actor: string) => {
  await jobForActor(jobId, actor, "applications");
  const application = await Application.findOne({ job_id: assertId(jobId), applicant: assertId(candidateId),
    isWithdrawn: { $ne: true } });
  if (!application) throw new AppError("Candidate has no eligible application", 404);
  await appService.updateApplicationStatus(String(application._id), actor, "hired");
  return { success: true };
};
const rescheduleInterview = async (id: string, data: { date: string | Date; start_time: string;
  end_time: string; timeZone?: string; meet_link?: string; interviewer?: string }, actor: string) => {
  const interview = await accessibleInterview(id, actor);
  if (interview.status !== "scheduled") throw new AppError("Only scheduled interviews can be rescheduled", 409);
  const { company, teamRole } = await jobForActor(String(interview.job_id), actor, "interviews");
  const assignee = data.interviewer || String(interview.interviewer);
  if (teamRole === "interviewer" && assignee !== String(interview.interviewer))
    throw new AppError("Only hiring managers can reassign interviews", 403);
  await assertInterviewer(company, assignee);
  const slot = slotFrom({ date: data.date, start_time: data.start_time, end_time: data.end_time,
    timeZone: data.timeZone || interview.timeZone || "UTC" });
  const candidate = String(interview.interviewee);
  const updated = await withCalendars([assignee, candidate], async ({ session, checkConflict, checkCandidateConflict }) => {
    await checkConflict(assignee, slot.startAt, slot.endAt);
    await checkCandidateConflict(candidate, slot.startAt, slot.endAt);
    return Interview.findOneAndUpdate({ _id: interview._id, status: "scheduled",
      updatedAt: interview.updatedAt }, { $set: { ...slot, interviewer: assignee,
      ...(data.meet_link !== undefined ? { meet_link: data.meet_link } : {}) }, $inc: { sequence: 1 } },
    { returnDocument: "after", runValidators: true, session });
  }, String(interview._id));
  if (!updated) throw new AppError("Interview was modified; refresh and retry", 409);
  // The team has fixed this time, so the candidate can no longer move it to one of the old options.
  await Invite.updateMany({ interview_id: updated._id, status: "booked" }, { $set: { status: "cancelled" } });
  await tryPostChat(actor, candidate, `Your interview has a new time: ${slotText(updated)}.`);
  try {
    await createNotification({ title: "Interview rescheduled", link: "/job-seeker/interviews",
      sender: actor, receiver: updated.interviewee,
      email: { body: `Your interview has a new time.\n\n${describeSlot(updated)}` } });
    if (assignee !== actor) await createNotification({
      title: assignee !== String(interview.interviewer) ? "You are assigned an interview" : "Interview rescheduled",
      link: "/recruiter/interviews", sender: actor, receiver: assignee,
      email: { body: `An interview assigned to you is scheduled as follows.\n\n${describeSlot(updated)}` } });
  } catch (error) { console.error("Interview notification failed", error); }
  return updated;
};
/** A calendar entry for one of the two people, or a teammate who can see the hiring calendar. */
const interviewCalendar = async (id: string, actor: string, role: string) => {
  const interview = role === "seeker" ? await Interview.findOne({ _id: assertId(id, "interview ID"), interviewee: actor }) : await accessibleInterview(id, actor);
  if (!interview) throw new AppError("Interview not found", 404);
  if (!interview.startAt || !interview.endAt) throw new AppError("This older interview has no exact time to export", 409);
  const job = await Job.findById(interview.job_id).select("title author companyId").populate<{ company: { companyName?: string } | null }>("company", "companyName").lean();
  const title = `Interview: ${job?.title || "JobHub"}${role === "seeker" && job?.company?.companyName ? ` at ${job.company.companyName}` : ""}`;
  return calendarFile({ id, startAt: interview.startAt, endAt: interview.endAt, title, details: describeSlot(interview), link: interview.meet_link,
    sequence: (interview.sequence || 0) + (interview.status === "cancelled" ? 1 : 0), cancelled: interview.status === "cancelled", updatedAt: interview.updatedAt });
};
export default { interviewCalendar, scheduleInterview, getInterviewsForUser, updateInterviewStatus, saveScorecard, hireCandidate, rescheduleInterview };
