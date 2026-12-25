import mongoose, { type Types } from "mongoose";
import Application from "./application.model";
import Job from "../Jobs/job.model";
import { publicJobFilter } from "../Jobs/job.lifecycle";
import conversationService from "../Conversations/conversations.services";
import Conversation, { IConversation } from "../Conversations/conversations.model";
import { createNotification } from "../Notifications/notifications.service";
import { replyInsights } from "./application.insights";
import { evaluateScreening, ScreeningAnswerInput } from "./application.screening";
import { AppError } from "../../lib/errors";
import { renderMessage } from "../Templates/template.render";
import { applicationMatches } from "../Matching/match.services";
import { assertId, escapeRegex, paging } from "../../lib/query";
import { assetIdFromReference, assertOwnedResume, offerLetter } from "../Asset/asset.services";
import Asset from "../Asset/asset.model";
import { companyForActor, jobForActor } from "../Company/company.access";
import { allowedATSStages, canSendOffer, effectiveOfferStatus } from "./application.pipeline";
import Interview from "../Interviews/interviews.model";
import CompanyMember from "../Company/company.member.model";
import Company from "../Company/company.model";
import Seeker from "../Seeker/seeker.model";
import User from "../User/user.model";
import Invite from "../Interviews/interview.invite.model";
import { notifyReferrer, referralFor } from "../Referrals/referral.services";
import { cancelUnstartedTests, testResults } from "../SkillTests/skill-test.services";

type Stage = NonNullable<IConversation["status"]>;
const RECRUITER_LINK = "/recruiter/applicants";
const applicationLink = (id: unknown) => `/job-seeker/applications/${id}`;
const notify = async (to: string, from: string, title: string, options: { link?: string; email?: string } = {}) => {
  try { await createNotification({ title, link: options.link || "/job-seeker/applications", sender: from, receiver: to,
    ...(options.email ? { email: { body: options.email } } : {}) }); }
  catch (error) { console.error("ATS notification failed", error); }
};
/** Candidates see one step, "Read", for both of the stages in which the team looks at applications. */
const readStages = ["under_review", "shortlisted"];
const companyNameOf = async (job: { author: Types.ObjectId; companyId?: Types.ObjectId }) =>
  (await Company.findOne(job.companyId ? { _id: job.companyId } : { userId: job.author }).select("companyName").lean())?.companyName || "The employer";
/** What the notice says, with the names the candidate knows. */
const stageTitle = (status: string, job: string, company: string) => readStages.includes(status) ? `${company} read your application for ${job}` :
  status === "interview" ? `${company} wants to talk with you about ${job}` : status === "hired" ? `You are hired: ${job} at ${company}` :
    status === "rejected" ? `Not selected this time: ${job} at ${company}` : `Application for ${job}: ${stageLabel(status)}`;
const stageLabel = (status: string) => readStages.includes(status) ? "read by the employer" : status.replace(/_/g, " ");

/** Everyone on the hiring team who may read applications: the owner, admins and recruiters. */
const hiringTeam = async (job: { author: Types.ObjectId; companyId?: Types.ObjectId }) => {
  const company = await Company.findOne(job.companyId ? { _id: job.companyId } : { userId: job.author }).select("_id").lean();
  const members = company ? await CompanyMember.find({ companyId: company._id, status: "active",
    role: { $in: ["admin", "recruiter"] } }).select("userId").lean() : [];
  return [...new Set([String(job.author), ...members.flatMap((member) => member.userId ? [String(member.userId)] : [])])];
};
/** Whoever posted the job gets the email; the rest of the team is told in the app only. */
const notifyNewApplication = async (job: { title?: string; author: Types.ObjectId; companyId?: Types.ObjectId; createdBy?: Types.ObjectId }, applicantId: string, applicationId: Types.ObjectId) => {
  const [team, applicant] = await Promise.all([hiringTeam(job), User.findById(applicantId).select("name").lean()]);
  const poster = team.includes(String(job.createdBy)) ? String(job.createdBy) : String(job.author);
  await Promise.all(team.map((userId) => notify(userId, applicantId, `${applicant?.name || "Somebody"} applied for ${job.title}`, { link: `${RECRUITER_LINK}/${applicationId}`,
    ...(userId === poster ? { email: `A candidate has applied for "${job.title}".` } : {}) })));
};

/** When an application ends, meetings still ahead are cancelled and past ones are closed off. */
const closeOpenInterviews = async (applicationId: Types.ObjectId, actorId: string, reason: string) => {
  const now = new Date();
  await Invite.updateMany({ application_id: applicationId, status: { $in: ["open", "booked"] } }, { $set: { status: "cancelled" } });
  await cancelUnstartedTests(applicationId);
  const open = await Interview.find({ application_id: applicationId, status: "scheduled" })
    .select("interviewer startAt date").lean();
  const upcoming = open.filter((row) => new Date(row.startAt || row.date).getTime() > now.getTime());
  const upcomingIds = upcoming.map((row) => row._id);
  await Interview.updateMany({ _id: { $in: upcomingIds }, status: "scheduled" }, { $set: { status: "cancelled" } });
  await Interview.updateMany({ _id: { $in: open.map((row) => row._id), $nin: upcomingIds }, status: "scheduled" },
    { $set: { status: "completed" } });
  const interviewers = [...new Set(upcoming.map((row) => String(row.interviewer)))].filter((id) => id !== actorId);
  await Promise.all(interviewers.map((id) => notify(id, actorId, `Interview cancelled: ${reason}`,
    { link: "/recruiter/interviews", email: `An interview assigned to you was cancelled: ${reason}.` })));
};
/** Keep the stage shown on the chat thread in step with the application. */
const syncConversation = async (application: { applicant: Types.ObjectId; job_id: Types.ObjectId }, status: Stage) => {
  try { await Conversation.updateMany({ participants: application.applicant, job_id: application.job_id },
    { $set: { status } }, { timestamps: false }); }
  catch (error) { console.error("Conversation status update failed", error); }
};
const createApplication = async ({ screening_answers, referral_code, ...data }: { cover_letter?: string; resume_url: string; applicant: string; job_id: string;
  screening_answers?: ScreeningAnswerInput[]; referral_code?: string }) => {
  assertId(data.job_id, "job ID");
  await assertOwnedResume(data.resume_url, data.applicant);
  const job = await Job.findOne({ _id: data.job_id, ...publicJobFilter() })
    .select("+screeningQuestions.knockout");
  if (!job) throw new AppError("Job is not accepting applications", 404);
  if (job.author.toString() === data.applicant) throw new AppError("Cannot apply to your own job", 403);
  const screening = evaluateScreening(job.screeningQuestions, screening_answers);
  const referral = await referralFor(referral_code, data.job_id, data.applicant);
  try {
    const { _id } = await Application.create({ ...data, ...screening, ...(referral ? { referral } : {}), paid_amount: 0,
      stageHistory: [{ to: "applied", actorId: data.applicant, at: new Date() }] });
    // Read back without the employer-only fields: this goes to the candidate.
    const application = await Application.findById(_id).orFail();
    return { application, job };
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
    // One row per job and candidate, so applying again after withdrawing reopens it.
    const now = new Date();
    const application = await Application.findOneAndUpdate({ job_id: data.job_id, applicant: data.applicant,
      isWithdrawn: true, status: { $ne: "rejected" } },
      { $set: { status: "applied", resume_url: data.resume_url, isWithdrawn: false, createdAt: now, updatedAt: now,
        ...screening, ...(referral ? { referral } : {}),
        ...(data.cover_letter ? { cover_letter: data.cover_letter } : {}) },
        $unset: { withdrawnAt: "", viewedAt: "", offer: "", rejection_note: "", employer_message: "", ...(data.cover_letter ? {} : { cover_letter: "" }) },
        $push: { stageHistory: { from: "withdrawn", to: "applied", actorId: data.applicant, at: now } } },
      { returnDocument: "after", runValidators: true, timestamps: false, overwriteImmutable: true })
      .select("-internalNotes -stageHistory.note -rejection_note");
    if (application) return { application, job };
    if (await Application.exists({ job_id: data.job_id, applicant: data.applicant, isWithdrawn: true }))
      throw new AppError("This application was already closed by the employer", 409);
    throw new AppError("You have already applied to this job", 409);
  }
};
const APPLIED_JOB_FIELDS = "title type author location locationType status salaryMin salaryMax salaryPeriod salaryCurrency applicationDeadline";
/** One application for its own page: what happened, what was sent, and who to write to. The hiring team's notes stay out. */
const getOwnApplication = async (id: string, applicantId: string) => {
  const row = await Application.findOne({ _id: assertId(id, "application ID"), applicant: applicantId })
    .select("-internalNotes -stageHistory.note -rejection_note").populate("offer.sentBy", "name image").populate("stageHistory.actorId", "name")
    .populate({ path: "job_id", select: `${APPLIED_JOB_FIELDS} category subcategory companyId`, populate: { path: "company", select: "companyName companyLogo companySize" } }).lean();
  if (!row) throw new AppError("Application not found", 404);
  const job = row.job_id as unknown as { _id: Types.ObjectId; author: Types.ObjectId; company?: { _id: Types.ObjectId } } | null;
  const waiting = row.status === "applied" && !row.isWithdrawn && job?.company;
  const assetId = assetIdFromReference(row.resume_url);
  const [conversation, resume, replies] = await Promise.all([
    job && Conversation.findOne({ participants: applicantId, job_id: job._id, hiddenFor: { $ne: applicantId } }).sort({ updatedAt: -1 }).select("_id").lean(),
    assetId ? Asset.findOne({ _id: assetId, owner: applicantId }).select("fileName size").lean() : null,
    waiting ? replyInsights([String(job!.company!._id)]) : null,
  ]);
  return { ...row, stageHistory: (row.stageHistory || []).map(({ from, to, at, actorId }) => {
      const actor = actorId as unknown as { _id: Types.ObjectId; name?: string } | null, byYou = String(actor?._id) === applicantId;
      return { from, to, at, byYou, ...(!byYou && actor?.name ? { by: actor.name } : {}) };
    }),
    resumeName: resume?.fileName, resumeSize: resume?.size, conversationId: conversation?._id, contactId: job?.author, usualReply: waiting ? replies!.get(String(job!.company!._id)) ?? null : null };
};
const getApplicationsByApplicant = async (applicantId: string) => {
  const rows = await Application.find({ applicant: applicantId })
    .select("-internalNotes -stageHistory.note -rejection_note")
    .populate({ path: "job_id", select: APPLIED_JOB_FIELDS, populate: { path: "company", select: "companyName companyLogo" } })
    .sort({ createdAt: -1 }).limit(300).lean();
  // "Usual reply time" only helps while waiting for the first answer.
  const companyOf = (row: any): string | undefined => row.status === "applied" && !row.isWithdrawn && row.job_id?.company ? String(row.job_id.company._id) : undefined;
  const replies = await replyInsights([...new Set(rows.map(companyOf).filter((id): id is string => !!id))]);
  return rows.map((row) => ({ ...row, usualReply: replies.get(companyOf(row) || "") ?? null }));
};
/** The interview of each application that matters now: the next one, or else the last, and times nobody has chosen from yet. */
const talksOf = async (ids: Types.ObjectId[]) => {
  const [interviews, invites] = await Promise.all([
    Interview.find({ application_id: { $in: ids }, status: { $ne: "cancelled" } }).select("application_id startAt endAt date type round status interviewer scorecard.submittedAt").sort({ startAt: 1 }).lean(),
    Invite.find({ application_id: { $in: ids }, status: "open", expiresAt: { $gt: new Date() } }).select("application_id slots expiresAt").lean()]);
  const found = new Map<string, { interview?: object; times?: { count: number; until: Date } }>(), now = Date.now();
  for (const { application_id, scorecard, ...row } of interviews) {
    const key = String(application_id), known = found.get(key)?.interview as { startAt?: Date; endAt?: Date } | undefined;
    if (!known || (known.endAt || known.startAt || new Date(0)).getTime() < now) found.set(key, { interview: { ...row, rated: !!scorecard?.submittedAt } });
  }
  for (const row of invites) found.set(String(row.application_id), { ...found.get(String(row.application_id)), times: { count: row.slots.filter((slot) => slot.startAt.getTime() > now).length, until: row.expiresAt } });
  return found;
};
const getRecruiterApplications = async (actorId: string, filters: any = {}, isAdmin = false) => {
  const bounds = paging(filters, 100);
  const statuses = ["applied", "under_review", "shortlisted", "interview", "offer", "rejected", "hired"];
  // "Read" covers two stages, so several may be asked for at once.
  const asked = String(filters.status || "").split(",").filter(Boolean);
  if (!asked.every((status) => statuses.includes(status))) throw new AppError("Invalid stage", 400);
  if (filters.screening && !["passed", "flagged"].includes(filters.screening)) throw new AppError("Invalid screening filter", 400);
  const query: Record<string, unknown> = { isWithdrawn: { $ne: true } };
  if (filters.screening) query.screeningFlagged = filters.screening === "flagged" ? true : { $ne: true };
  if (!isAdmin) {
    const { company } = await companyForActor(actorId, "applications");
    const jobs = await Job.distinct("_id", { $or: [{ companyId: company._id }, { author: company.userId }] });
    query.job_id = { $in: jobs };
  }
  if (asked.length) query.status = asked.length > 1 ? { $in: asked } : asked[0];
  if (filters.id) query._id = assertId(filters.id, "application ID");
  if (filters.jobId) query.job_id = { $eq: assertId(filters.jobId, "job ID"),
    ...(isAdmin ? {} : { $in: (query.job_id as { $in: unknown[] }).$in }) };
  if (filters.q) {
    // By the name of the person or of the job, among this company's own applications only.
    const text = new RegExp(escapeRegex(String(filters.q).trim()), "i"), scope = { isWithdrawn: { $ne: true }, ...(query.job_id ? { job_id: query.job_id } : {}) };
    const [people, titled] = await Promise.all([
      Application.distinct("applicant", scope).then((ids) => User.distinct("_id", { _id: { $in: ids }, name: text })),
      Job.distinct("_id", { title: text, ...(query.job_id ? { _id: query.job_id } : {}) })]);
    query.$or = [{ applicant: { $in: people } }, { job_id: { $in: titled } }];
  }
  const [applications, total] = await Promise.all([
    Application.find(query).select("+screeningFlagged +screeningAnswers.passed +referral").populate("referral.referrerId", "name").populate("applicant", "name email image")
      .populate("job_id", "title location type author companyId").sort({ boostPriority: -1, createdAt: -1 })
      .skip((bounds.page - 1) * bounds.limit).limit(bounds.limit).lean(),
    Application.countDocuments(query),
  ]);
  const ids = applications.map((row) => row._id);
  const [matches, tests, talks] = await Promise.all([applicationMatches(applications), testResults(ids), talksOf(ids)]);
  const rows = applications.map(({ referral, ...application }, index) => {
    const offerStatus = effectiveOfferStatus(application.offer);
    return { ...application, match: matches[index], tests: tests.get(String(application._id)) || [], ...talks.get(String(application._id)),
      ...(referral ? { referredBy: (referral.referrerId as unknown as { name?: string } | null)?.name || "A former member" } : {}), ...(application.offer?.status ? { offer: { ...application.offer, status: offerStatus } } : {}),
      allowedTransitions: allowedATSStages(String(application.status), offerStatus),
      canChangeOffer: application.status === "offer" && offerStatus === "sent",
      canSendOffer: canSendOffer(String(application.status), offerStatus) };
  });
  return { applications: rows, pagination: { ...bounds, total, totalPages: Math.ceil(total / bounds.limit) } };
};

/** Everything the hiring team sees on the page of one applicant. */
const getApplicantPage = async (id: string, actorId: string, isAdmin = false) => {
  const { applications: [row] } = await getRecruiterApplications(actorId, { id: assertId(id, "application ID") }, isAdmin);
  if (!row) throw new AppError("Application not found", 404);
  const person = row.applicant as unknown as { _id: Types.ObjectId } | null, assetId = assetIdFromReference(row.resume_url);
  const actors = [...(row.internalNotes || []).map((note) => note.authorId), ...(row.stageHistory || []).map((step) => step.actorId)].filter((who): who is Types.ObjectId => !!who);
  const [profile, account, resume, users, interviews, conversation] = await Promise.all([
    person && Seeker.findOne({ userId: person._id, "privacy.profileVisibility": "public" }).select("designation userLocation skills badges experienceLevel workExperiences educations").lean(),
    person && User.findById(person._id).select("phoneNumber").lean(),
    assetId ? Asset.findById(assetId).select("fileName size").lean() : null,
    User.find({ _id: { $in: actors } }).select("name").lean(),
    Interview.find({ application_id: row._id, "scorecard.submittedAt": { $exists: true } }).select("startAt date type round interviewer scorecard").populate("interviewer", "name image").sort({ startAt: -1 }).lean(),
    person && Conversation.findOne({ participants: { $all: [new mongoose.Types.ObjectId(actorId), person._id] } }).select("_id").lean(),
  ]);
  const names = new Map(users.map((user) => [String(user._id), user.name]));
  return { ...row, phone: account?.phoneNumber, resumeName: resume?.fileName, resumeSize: resume?.size, conversationId: conversation?._id, profile,
    internalNotes: (row.internalNotes || []).map((note) => ({ text: note.text, createdAt: note.createdAt, by: names.get(String(note.authorId)) || "A former teammate" })),
    stageHistory: (row.stageHistory || []).map(({ from, to, at, note, actorId: who }) => ({ from, to, at, note, by: String(who) === String(person?._id) ? undefined : names.get(String(who)) })),
    ratings: interviews.map(({ scorecard, interviewer, ...talk }) => ({ ...talk, by: (interviewer as unknown as { name?: string } | null)?.name || "A former teammate", ...scorecard, submittedBy: undefined })) };
};

/** `note` stays with the hiring team; `message` is read by the candidate. */
const transition = async (id: string, actorId: string, status: Stage, note?: string, isAdmin = false, message?: string) => {
  const application = await Application.findOne({ _id: assertId(id, "application ID"), isWithdrawn: { $ne: true } });
  if (!application) throw new AppError("Application not found", 404);
  const job = isAdmin ? await Job.findById(application.job_id) : (await jobForActor(String(application.job_id), actorId, "applications")).job;
  if (!job) throw new AppError("Application not found", 404);
  const previous = (application.status || "applied") as Stage;
  if (status === previous) return application;
  const offerStatus = effectiveOfferStatus(application.offer);
  if (!allowedATSStages(previous, offerStatus).includes(status))
    throw new AppError(status === "hired" && previous === "offer" ? "Candidate must accept the offer before hiring" :
      `Cannot move from ${previous} to ${status}`, 409);
  const updated = await Application.findOneAndUpdate({ _id: application._id, status: previous, isWithdrawn: { $ne: true } },
    { $set: { status, ...(status === "rejected" ? { rejection_note: note || "", ...(message ? { employer_message: message } : {}) } : {}),
      ...(offerStatus === "expired" ? { "offer.status": "expired" } : {}) }, ...(previous === "rejected" ? { $unset: { rejection_note: "", employer_message: "" } } : {}), $min: { viewedAt: new Date() },
      $push: { stageHistory: { from: previous, to: status, actorId, at: new Date(), ...(note ? { note } : {}) } } },
    { returnDocument: "after", runValidators: true });
  if (!updated) throw new AppError("Application was modified; refresh and retry", 409);
  if (["under_review", "shortlisted", "interview"].includes(status)) {
    // The recruiter handling the application gets a chat with the candidate, and so does the owner.
    // The owner's thread stays out of the candidate's inbox until someone writes in it.
    const candidate = String(application.applicant);
    const owner = String(job.author);
    const handler = isAdmin ? owner : actorId;
    const details = { status, role: job.title, job_id: String(job._id) };
    try {
      await conversationService.createConversationService([candidate, handler], handler, details);
      if (handler !== owner) await conversationService.createConversationService([candidate, owner], owner,
        { ...details, hiddenFor: candidate });
    } catch (error) { console.error("Application conversation unavailable", error); }
  }
  await syncConversation(application, status);
  if (["hired", "rejected"].includes(status)) await closeOpenInterviews(application._id, actorId, `application ${status}`);
  if (status === "hired") await notifyReferrer(application._id, "hired");
  // From one of these stages to the other nothing changes for the candidate, unless the team wrote something.
  if (message || ![previous, status].every((stage) => readStages.includes(stage))) await notify(String(application.applicant), actorId, previous === "rejected" ? `${await companyNameOf(job)} is looking at your application for ${job.title} again` : stageTitle(status, job.title, await companyNameOf(job)),
    { link: applicationLink(application._id), email: message || (previous === "rejected" ? `The employer is looking at your application for "${job.title}" again.` : status === "hired" ? `Congratulations! You have been hired for "${job.title}".` :
      status === "rejected" ? `The employer has decided not to move forward with your application for "${job.title}".` :
        readStages.includes(status) ? `The employer has read your application for "${job.title}".` :
          `Your application for "${job.title}" is now at this stage: ${stageLabel(status)}.`) });
  return updated;
};
const updateApplicationStatus = (id: string, actorId: string, status: Stage, note?: string, isAdmin = false, message?: string) =>
  transition(id, actorId, status, note, isAdmin, message);

const atsAction = async (id: string, actorId: string, role: string, body: any) => {
  assertId(id, "application ID");
  if (body.action === "offer-response") {
    if (role !== "seeker") throw new AppError("Only the candidate may respond", 403);
    const application = await Application.findOne({ _id: id, applicant: actorId, status: "offer", isWithdrawn: { $ne: true },
      "offer.status": "sent", "offer.expiresAt": { $gt: new Date() } });
    if (!application) throw new AppError("No active offer available", 409);
    const decision: "accepted" | "declined" = body.decision;
    const next = decision === "declined" ? "rejected" : "offer";
    const updated = await Application.findOneAndUpdate({ _id: id, applicant: actorId, "offer.status": "sent", "offer.expiresAt": { $gt: new Date() }, status: "offer" },
      { $set: { "offer.status": decision, "offer.respondedAt": new Date(), status: next },
        ...(next === "rejected" ? { $push: { stageHistory: { from: "offer", to: "rejected", actorId, note: "Offer declined", at: new Date() } } } : {}) },
      { returnDocument: "after", runValidators: true }).select("-internalNotes -stageHistory.note -rejection_note");
    if (!updated) throw new AppError("Offer already answered", 409);
    await syncConversation(application, next);
    if (next === "rejected") await closeOpenInterviews(application._id, actorId, "the candidate declined the offer");
    const job = await Job.findById(application.job_id).select("author title");
    const recipients = [...new Set([job?.author, application.offer?.sentBy].filter(Boolean).map(String))], person = await User.findById(actorId).select("name").lean();
    await Promise.all(recipients.map((to) => notify(to, actorId, `${person?.name || "The candidate"} ${decision} your offer for ${job?.title || "a job"}`,
      { link: `${RECRUITER_LINK}/${id}`, email: `The candidate has ${decision} your offer for "${job?.title || "a job"}".` })));
    return updated;
  }
  if (role !== "recruiter" && role !== "admin") throw new AppError("Recruiter access required", 403);
  const application = await Application.findOne({ _id: id, isWithdrawn: { $ne: true } });
  if (!application) throw new AppError("Application not found", 404);
  const job = role === "admin" ? await Job.findById(application.job_id) :
    (await jobForActor(String(application.job_id), actorId, "applications")).job;
  if (!job) throw new AppError("Application not found", 404);
  if (body.action === "stage") {
    if (body.message && body.status !== "rejected") throw new AppError("A message can only be sent with a rejection here", 400);
    const [person, company] = body.message ? await Promise.all([User.findById(application.applicant).select("name").lean(), companyNameOf(job)]) : [];
    const text = body.message && renderMessage(body.message, { candidate_name: person?.name || "there", job_title: job.title, company_name: company || "the hiring team" });
    return transition(id, actorId, body.status, body.note, role === "admin", text);
  }
  if (body.action === "viewed") {
    // $min keeps the earliest time. Staff looking into a problem is not the employer viewing it.
    if (role === "recruiter") await Application.updateOne({ _id: id }, { $min: { viewedAt: new Date() } }, { timestamps: false });
    return { _id: application._id, viewedAt: application.viewedAt || (role === "recruiter" ? new Date() : undefined) };
  }
  if (body.action === "note") {
    const updated = await Application.findOneAndUpdate({ _id: id, isWithdrawn: { $ne: true } },
      { $push: { internalNotes: { text: body.text, authorId: actorId, createdAt: new Date() } } },
      { returnDocument: "after", runValidators: true });
    return updated;
  }
  if (body.action === "offer") {
    const live = effectiveOfferStatus(application.offer) === "sent" && application.status === "offer", changing = live && body.change === true;
    if (!changing && !canSendOffer(String(application.status), effectiveOfferStatus(application.offer))) throw new AppError("Screen the application before offering", 409);
    if (body.expiresAt.getTime() <= Date.now()) throw new AppError("Offer expiration must be in the future", 400);
    if (body.startDate && body.startDate.getTime() < Date.now() - 86400_000) throw new AppError("The first day must be in the future", 400);
    // The letter of the offer before may stay; any other one must be this person's own upload.
    const kept = changing && application.offer?.letter?.assetId && String(application.offer.letter.assetId) === body.letterId ? application.offer.letter : undefined;
    const letter = kept ? { assetId: kept.assetId, name: kept.name, size: kept.size } : body.letterId ? await offerLetter(body.letterId, actorId) : undefined;
    // Replacing an offer: match its send time so two recruiters cannot both replace it.
    const updated = await Application.findOneAndUpdate({ _id: id, status: application.status, isWithdrawn: { $ne: true },
      ...(application.status === "offer" ? { "offer.sentAt": application.offer?.sentAt, "offer.status": application.offer?.status } : {}) },
      { $set: { status: "offer", offer: { salary: body.salary, currency: body.currency, message: body.message || "",
        period: body.period, startDate: body.startDate, contract: body.contract, trialMonths: body.trialMonths, terms: body.terms || undefined, letter,
        expiresAt: body.expiresAt, status: "sent", sentAt: new Date(), sentBy: actorId } }, $min: { viewedAt: new Date() },
        $push: { stageHistory: { from: application.status, to: "offer", actorId, at: new Date(), ...(changing ? { note: "The offer was changed" } : {}) } } },
      { returnDocument: "after", runValidators: true });
    if (!updated) throw new AppError("Application was modified; refresh and retry", 409);
    await syncConversation(application, "offer");
    await notify(String(application.applicant), actorId, changing ? `Your offer for ${job.title} was changed` : `New offer for ${job.title}`,
      { link: `${applicationLink(application._id)}/offer`, email: `${changing ? "The offer has changed" : "You have received an offer"} for "${job.title}": ${body.currency} ${body.salary.toLocaleString("en-US")}${body.period ? ` ${body.period}` : ""}.\n\n` +
        `Please accept or decline it before ${body.expiresAt.toUTCString()}.` });
    return updated;
  }
  throw new AppError("Unsupported ATS action", 400);
};
const deleteApplication = async (id: string, applicantId: string) => {
  const application = await Application.findOne({ _id: assertId(id, "application ID"), applicant: applicantId,
    isWithdrawn: { $ne: true }, status: { $ne: "hired" } });
  if (!application) throw new AppError("Application not found or cannot be withdrawn", 404);
  const updated = await Application.findOneAndUpdate({ _id: id, applicant: applicantId, isWithdrawn: { $ne: true }, status: application.status },
    { $set: { isWithdrawn: true, withdrawnAt: new Date() },
      $push: { stageHistory: { from: application.status, to: "withdrawn", actorId: applicantId, at: new Date() } } }, { returnDocument: "after" });
  if (!updated) throw new AppError("Application already updated", 409);
  await closeOpenInterviews(updated._id, applicantId, "the candidate withdrew");
  return { _id: updated._id, withdrawn: true };
};

/** Scheduled: mark lapsed offers and tell both sides, so nobody waits on a dead offer. */
const expireOffers = async (now = new Date()) => {
  let expired = 0;
  const due = Application.find({ status: "offer", "offer.status": "sent", "offer.expiresAt": { $lte: now },
    isWithdrawn: { $ne: true } }).select("_id").limit(500).cursor();
  for await (const { _id } of due) {
    const application = await Application.findOneAndUpdate({ _id, status: "offer", "offer.status": "sent",
      "offer.expiresAt": { $lte: now } }, { $set: { "offer.status": "expired" } }, { returnDocument: "after" });
    if (!application) continue;
    expired++;
    const job = await Job.findById(application.job_id).select("title author");
    if (!job) continue;
    await notify(String(application.applicant), String(job.author), `Your offer for ${job.title} has expired`, { link: applicationLink(_id) });
    const recipients = [...new Set([job.author, application.offer?.sentBy].filter(Boolean).map(String))];
    await Promise.all(recipients.map((id) => notify(id, String(application.applicant), `Offer for ${job.title} expired without an answer`,
      { link: `${RECRUITER_LINK}/${_id}`, email: `Your offer for "${job.title}" expired without an answer. You can send a new one from the applicants page.` })));
  }
  return expired;
};
export default { getApplicantPage, expireOffers, notifyNewApplication, createApplication, getApplicationsByApplicant, getOwnApplication, getRecruiterApplications,
  updateApplicationStatus, atsAction, deleteApplication };
