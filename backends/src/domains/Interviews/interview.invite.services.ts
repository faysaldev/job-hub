import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import Application from "../Applications/application.model";
import appService from "../Applications/application.services";
import { companyForActor, jobForActor } from "../Company/company.access";
import Job from "../Jobs/job.model";
import { tryPostChat } from "../Messages/message.post";
import { createNotification } from "../Notifications/notifications.service";
import { assertInterviewer } from "./interviews.access";
import { withCalendars } from "./interviews.calendar";
import Interview from "./interviews.model";
import Invite, { IInterviewInvite, InviteSlot } from "./interview.invite.model";
import { createInterviewSlot } from "./interviews.slot";
import { describeSlot, slotText } from "./interview.text";

const MAX_SLOTS = 40;
/** The interviewer needs some warning; the same limit applies to moving a booked time. */
const NOTICE_MS = 60 * 60_000;
export interface InviteInput { application_id: string; interviewer?: string; durationMinutes: number; type: IInterviewInvite["type"]; meet_link?: string; note?: string; round?: IInterviewInvite["round"];
  timeZone: string; windows: Array<{ date: Date; start_time: string; end_time: string }> }

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
/** "Tuesday 9:00 to 12:00, 45 minutes each" becomes the separate times a candidate can pick. */
export const splitWindows = ({ windows, durationMinutes, timeZone }: Pick<InviteInput, "windows" | "durationMinutes" | "timeZone">, now = new Date()): InviteSlot[] => {
  const slots: InviteSlot[] = [];
  for (const window of windows) {
    const end = minutesOf(window.end_time);
    for (let start = minutesOf(window.start_time); start + durationMinutes <= end; start += durationMinutes) {
      try {
        const { timeZone: _zone, ...slot } = createInterviewSlot({ date: window.date, start_time: clock(start), end_time: clock(start + durationMinutes), timeZone }, new Date(0));
        slots.push(slot);
      } catch (error) { throw new AppError(error instanceof Error ? error.message : "Invalid time", 400); }
    }
  }
  const kept: InviteSlot[] = [];
  for (const slot of slots.sort((a, b) => a.startAt.getTime() - b.startAt.getTime()))
    if (slot.startAt.getTime() > now.getTime() + NOTICE_MS && (!kept.length || slot.startAt >= kept[kept.length - 1].endAt)) kept.push(slot);
  if (!kept.length) throw new AppError("Choose at least one time that is more than an hour away and long enough for the interview", 400);
  if (kept.length > MAX_SLOTS) throw new AppError(`That makes ${kept.length} times to choose from. Offer at most ${MAX_SLOTS}`, 400);
  return kept;
};
/** Leaves out times that have passed, or that either person has since filled. */
const freeSlots = async (invite: Pick<IInterviewInvite, "slots" | "interviewer" | "interviewee" | "interview_id">, now = new Date()) => {
  const ahead = invite.slots.filter((slot) => slot.startAt.getTime() > now.getTime() + NOTICE_MS);
  if (!ahead.length) return [];
  const taken = await Interview.find({ $or: [{ interviewer: invite.interviewer }, { interviewee: invite.interviewee }], status: "scheduled",
    startAt: { $lt: ahead[ahead.length - 1].endAt }, endAt: { $gt: ahead[0].startAt }, _id: { $ne: invite.interview_id } }).select("startAt endAt").lean();
  return ahead.filter((slot) => !taken.some((row) => row.startAt! < slot.endAt && row.endAt! > slot.startAt));
};

export const createInvite = async (input: InviteInput, actor: string) => {
  const application = await Application.findOne({ _id: assertId(input.application_id, "application ID"), isWithdrawn: { $ne: true },
    status: { $in: ["under_review", "shortlisted", "interview"] } });
  if (!application) throw new AppError("Screen this candidate before scheduling an interview", 409);
  const { job, company } = await jobForActor(String(application.job_id), actor, "jobs");
  const interviewer = input.interviewer || actor;
  await assertInterviewer(company, interviewer);
  const slots = splitWindows(input);
  const details = { application_id: application._id, job_id: job._id, companyId: company._id, interviewer: new Types.ObjectId(interviewer),
    interviewee: application.applicant, createdBy: new Types.ObjectId(actor), durationMinutes: input.durationMinutes, type: input.type,
    meet_link: input.meet_link || undefined, note: input.note, round: input.round, timeZone: input.timeZone, slots, expiresAt: slots[slots.length - 1].startAt };
  if (!(await freeSlots(details)).length) throw new AppError("The interviewer or the candidate is busy at all of these times", 409);
  // New times replace the ones the candidate has not answered yet.
  await Invite.updateMany({ application_id: application._id, status: "open" }, { $set: { status: "cancelled" } });
  const invite = await Invite.create(details);
  if (application.status !== "interview") {
    try { await appService.updateApplicationStatus(String(application._id), actor, "interview"); }
    catch (error) { await Invite.deleteOne({ _id: invite._id }); throw error; }
  }
  await createNotification({ title: `${company.companyName || "The hiring team"} offers ${slots.length} interview ${slots.length === 1 ? "time" : "times"} for ${job.title}`, link: `/job-seeker/interviews?choose=${application._id}`, sender: actor, receiver: application.applicant,
    email: { body: `${company.companyName || "The hiring team"} would like to interview you for "${job.title}".\n\nChoose the time that suits you best: ` +
      `${slots.length} ${slots.length === 1 ? "time is" : "times are"} open.${input.note ? `\n\n${input.note}` : ""}` } })
    .catch((error) => console.error("Interview invite notice failed", error));
  return invite;
};

export const invitesFor = async (user: { _id: string; role: string }) => {
  const seeker = user.role === "seeker";
  const company = seeker ? null : (await companyForActor(user._id, "applications")).company;
  const rows = await Invite.find(seeker ? { interviewee: user._id, status: { $in: ["open", "booked"] } } : { companyId: company!._id, status: { $in: ["open", "booked"] } })
    .populate("job_id", "title").populate("companyId", "companyName companyLogo").populate(seeker ? "interviewer" : "interviewee", "name image")
    .populate("interview_id", "status startAt").sort({ createdAt: -1 }).limit(100).lean();
  const now = Date.now();
  const list = [];
  for (const row of rows) {
    const interview = row.interview_id as unknown as { _id: Types.ObjectId; status: string; startAt: Date } | undefined;
    const movable = row.status === "open" ? row.expiresAt.getTime() > now : interview?.status === "scheduled" && interview.startAt.getTime() > now + NOTICE_MS;
    if (!movable) continue; // Over, or no longer in the candidate's hands.
    const id = (value: unknown) => ((value as { _id?: Types.ObjectId } | null)?._id ?? value) as Types.ObjectId;
    const slots = await freeSlots({ ...row, interviewer: id(row.interviewer), interviewee: id(row.interviewee), interview_id: interview?._id });
    list.push({ ...row, slots, interview_id: interview?._id, bookedFor: interview?.startAt });
  }
  return list;
};

export const bookInvite = async (inviteId: string, userId: string, startAt: Date) => {
  const invite = await Invite.findOne({ _id: assertId(inviteId, "invitation ID"), interviewee: userId, status: { $in: ["open", "booked"] } }).lean<IInterviewInvite>();
  if (!invite) throw new AppError("This interview invitation is no longer open", 409);
  const slot = invite.slots.find((row) => row.startAt.getTime() === startAt.getTime());
  if (!slot || slot.startAt.getTime() <= Date.now() + NOTICE_MS) throw new AppError("Choose one of the times that are still open", 409);
  const application = await Application.findOne({ _id: invite.application_id, isWithdrawn: { $ne: true }, status: "interview" }).select("_id").lean();
  if (!application) throw new AppError("This application is no longer at the interview stage", 409);
  const { company, job } = await jobForActor(String(invite.job_id), String(invite.createdBy), "view").catch(() => { throw new AppError("This interview invitation is no longer open", 409); });
  await assertInterviewer(company, String(invite.interviewer)).catch(() => { throw new AppError("The interviewer has changed. Ask the hiring team for new times", 409); });
  const { interview, moved } = await withCalendars([String(invite.interviewer), userId], async ({ session, checkConflict, checkCandidateConflict }) => {
    await checkConflict(String(invite.interviewer), slot.startAt, slot.endAt).catch((error) => {
      // Anything else, such as two bookings meeting, must reach the transaction so it can try again.
      throw error instanceof AppError ? new AppError("Someone just took this time. Please choose another", 409) : error;
    });
    await checkCandidateConflict(userId, slot.startAt, slot.endAt);
    const details = { date: slot.date, startAt: slot.startAt, endAt: slot.endAt, start_time: slot.start_time, end_time: slot.end_time, timeZone: invite.timeZone };
    const saved = invite.interview_id ?
      await Interview.findOneAndUpdate({ _id: invite.interview_id, status: "scheduled", startAt: { $gt: new Date(Date.now() + NOTICE_MS) } },
        { $set: details, $inc: { sequence: 1 } }, { session, returnDocument: "after", runValidators: true }) :
      (await Interview.create([{ ...details, application_id: invite.application_id, job_id: invite.job_id, interviewer: invite.interviewer,
        interviewee: invite.interviewee, type: invite.type, meet_link: invite.meet_link, note: invite.note, round: invite.round }], { session }))[0];
    if (!saved) throw new AppError("This interview can no longer be moved", 409);
    // Only the state we read may be booked: cancelled or answered in another tab meanwhile means no booking.
    const claimed = await Invite.updateOne({ _id: invite._id, status: invite.status, updatedAt: invite.updatedAt },
      { $set: { status: "booked", interview_id: saved._id } }, { session });
    if (!claimed.modifiedCount) throw new AppError("This invitation has just changed. Refresh and try again", 409);
    return { interview: saved, moved: !!invite.interview_id };
  }, invite.interview_id && String(invite.interview_id));
  const text = `${moved ? "moved the interview" : "booked an interview"} for ${job.title}`;
  await Promise.all([...new Set([String(invite.interviewer), String(invite.createdBy)])].map((receiver) => createNotification({ title: `The candidate ${text}`,
    link: "/recruiter/interviews", sender: userId, receiver, email: { body: `The candidate ${text}.\n\n${describeSlot(interview)}` } })
    .catch((error) => console.error("Interview booking notice failed", error))));
  await createNotification({ title: `Interview ${moved ? "moved" : "booked"}: ${job.title}`, link: "/job-seeker/interviews", sender: invite.interviewer, receiver: userId,
    email: { body: `Your interview for "${job.title}" is ${moved ? "moved" : "booked"}.\n\n${describeSlot(interview)}` } }).catch((error) => console.error("Interview booking notice failed", error));
  await tryPostChat(userId, String(invite.createdBy), `I ${text}: ${slotText(interview)}.`);
  return interview;
};

export const cancelInvite = async (inviteId: string, actor: string) => {
  const { company } = await companyForActor(actor, "jobs");
  const invite = await Invite.findOneAndUpdate({ _id: assertId(inviteId, "invitation ID"), companyId: company._id, status: "open" },
    { $set: { status: "cancelled" } }, { returnDocument: "after" }).populate<{ job_id: { title?: string } | null }>("job_id", "title");
  if (!invite) throw new AppError("No open invitation found. A booked interview is cancelled from the calendar", 404);
  await createNotification({ title: `Interview times withdrawn: ${invite.job_id?.title || "a job"}`, link: "/job-seeker/interviews", sender: actor, receiver: invite.interviewee })
    .catch((error) => console.error("Interview invite notice failed", error));
  return { cancelled: true };
};

/** Scheduled: nobody picked a time. The recruiter hears about it instead of waiting. */
export const expireInvites = async (now = new Date()) => {
  let expired = 0;
  for (const { _id } of await Invite.find({ status: "open", expiresAt: { $lte: now } }).select("_id").limit(500).lean()) {
    const invite = await Invite.findOneAndUpdate({ _id, status: "open" }, { $set: { status: "expired" } });
    if (!invite) continue;
    expired++;
    const job = await Job.findById(invite.job_id).select("title").lean();
    await createNotification({ title: `No interview time was chosen for ${job?.title || "a job"}`, link: "/recruiter/interviews", sender: invite.interviewee, receiver: invite.createdBy,
      email: { body: `The candidate did not choose any of the interview times you offered for "${job?.title || "a job"}". You can offer new ones.` } })
      .catch((error) => console.error("Interview invite notice failed", error));
  }
  return expired;
};
