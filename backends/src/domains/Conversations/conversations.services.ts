import Conversation, { IConversation } from "./conversations.model";
import { Types } from "mongoose";
import Job from "../Jobs/job.model";
import Application from "../Applications/application.model";
import User from "../User/user.model";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { companyForActor } from "../Company/company.access";
import TalentOffer from "../Talent/talent.model";
import Seeker from "../Seeker/seeker.model";
import Message from "../Messages/message.model";
import Company from "../Company/company.model";
import CompanyMember from "../Company/company.member.model";

/** Has this company moved an application from the candidate past "applied"? */
const SCREENED = ["under_review", "shortlisted", "interview", "offer", "hired"] as const;
const companyJobIds = (company: { _id: Types.ObjectId; userId: Types.ObjectId }) =>
  Job.distinct("_id", { $or: [{ companyId: company._id }, { author: company.userId }] });

/** The candidate accepted this company's offer to talk, which opens a chat without an application. */
const acceptedOffer = (companyId: Types.ObjectId, userId: Types.ObjectId) => TalentOffer.exists({ companyId, userId, status: "accepted" });

/** Checked on every send, because access can end after a thread was opened. */
const assertCanMessage = async (senderId: string, receiverId: string) => {
  const users = await User.find({ _id: { $in: [senderId, receiverId] } })
    .select("role isDeleted suspendedAt isEmailVerified +blockedUsers").lean();
  const sender = users.find((user) => String(user._id) === senderId);
  const receiver = users.find((user) => String(user._id) === receiverId);
  if (!sender || !receiver || receiver.isDeleted || receiver.suspendedAt || !receiver.isEmailVerified)
    throw new AppError("This person can no longer receive messages", 403);
  if (sender.blockedUsers?.some((id) => String(id) === receiverId)) throw new AppError("Unblock this person to send a message", 403);
  if (receiver.blockedUsers?.some((id) => String(id) === senderId)) throw new AppError("This person is not accepting messages from you", 403);
  const recruiter = users.find((user) => user.role === "recruiter");
  const seeker = users.find((user) => user.role === "seeker");
  if (!recruiter || !seeker) throw new AppError("Conversation is not permitted", 403);
  const workspace = await companyForActor(String(recruiter._id), "applications").catch((error) => {
    if (error instanceof AppError && error.statusCode < 500) return null;
    throw error;
  });
  if (!workspace || (!(await Application.exists({ applicant: seeker._id, isWithdrawn: { $ne: true },
    job_id: { $in: await companyJobIds(workspace.company) } })) && !(await acceptedOffer(workspace.company._id, seeker._id))))
    throw new AppError("This conversation is closed because there is no active application", 403);
};

const ensureParticipant = async (conversationId: string, userId: string) => {
  assertId(conversationId, "conversation ID");
  const conversation = await Conversation.findOne({ _id: conversationId, participants: userId });
  if (!conversation) throw new AppError("Conversation not found", 404);
  return conversation;
};

const findConversationByParticipantsService = async (ids: string[], currentUserId: string) => {
  if (ids.length !== 2 || !ids.includes(currentUserId)) throw new AppError("Invalid participants", 400);
  ids.forEach((id) => assertId(id, "participant"));
  return Conversation.findOne({ participants: { $all: ids, $size: 2 } })
    .populate("participants", "name image");
};
const createConversationService = async (ids: string[], currentUserId: string,
  metadata: { status?: IConversation["status"]; role?: string; job_id?: string; hiddenFor?: string } = {}) => {
  if (ids.length !== 2 || ids[0] === ids[1] || !ids.includes(currentUserId)) {
    throw new AppError("Private conversation requires two distinct participants", 400);
  }
  ids.forEach((id) => assertId(id, "participant"));
  if (metadata.job_id) {
    const job = await Job.findById(assertId(metadata.job_id, "job ID")).select("author companyId");
    const application = job && await Application.findOne({ job_id: job._id, applicant: { $in: ids },
      isWithdrawn: { $ne: true } }).select("applicant").lean();
    if (!job || !application) throw new AppError("Conversation must correspond to an application", 403);
    // The other side is the job's owner or a teammate who may handle its applications.
    const recruiterId = ids.find((id) => id !== String(application.applicant))!;
    if (recruiterId !== String(job.author)) {
      const { company } = await companyForActor(recruiterId, "applications");
      if (job.companyId ? String(job.companyId) !== String(company._id) : String(job.author) !== String(company.userId))
        throw new AppError("Conversation must correspond to an application", 403);
    }
  } else {
    const users = await User.find({ _id: { $in: ids }, isDeleted: { $ne: true }, suspendedAt: { $exists: false }, isEmailVerified: true })
      .select("role").lean();
    if (users.length !== 2 || !users.some((user) => user.role === "recruiter") ||
        !users.some((user) => user.role === "seeker")) throw new AppError("Conversation is not permitted", 403);
    const recruiterId = users.find((user) => user.role === "recruiter")!._id;
    const seekerId = users.find((user) => user.role === "seeker")!._id;
    // Team recruiters can contact candidates for applications belonging to their active workspace.
    // Revoked team members must not open new threads by knowing a candidate's user ID.
    const { company } = await companyForActor(String(recruiterId), "applications");
    const jobs = await companyJobIds(company), offer = await acceptedOffer(company._id, seekerId);
    if (!offer && !(await Application.exists({ applicant: seekerId, job_id: { $in: jobs }, isWithdrawn: { $ne: true } }))) {
      throw new AppError("Conversation requires an active application with your company", 403);
    }
    // A candidate whose application is being handled can be messaged by the whole hiring team, exactly
    // like the job's owner. Before that, the candidate's contact preference decides.
    if (!offer && String(recruiterId) === currentUserId &&
        !(await Application.exists({ applicant: seekerId, job_id: { $in: jobs }, isWithdrawn: { $ne: true }, status: { $in: SCREENED } })) &&
        !(await Seeker.exists({ userId: seekerId, "privacy.allowContact": true })))
      throw new AppError("Candidate does not allow direct contact", 403);
  }
  let conversation = await Conversation.findOne({ participants: { $all: ids, $size: 2 } });
  if (conversation) {
    // Never allow untrusted conversation creation to overwrite unrelated metadata.
    // With a job, the caller is the application workflow: show the application now being handled.
    await Conversation.updateOne({ _id: conversation._id }, { $pull: { hiddenFor: currentUserId },
      ...(metadata.job_id ? { $set: { status: metadata.status, role: metadata.role, job_id: metadata.job_id } } : {}) });
    return Conversation.findById(conversation._id);
  }
  conversation = await Conversation.create({ participants: ids, ...(metadata.hiddenFor ? { hiddenFor: [metadata.hiddenFor] } : {}),
    ...(metadata.job_id ? { status: metadata.status, role: metadata.role, job_id: metadata.job_id } : {}) });
  return conversation;
};
const deleteConversationService = async (id: string, userId: string) => {
  await ensureParticipant(id, userId);
  // 'Delete' means hide from this member only; preserve the other member's history.
  await Conversation.updateOne({ _id: id, participants: userId }, { $addToSet: { hiddenFor: userId } });
  return { hidden: true };
};
/** Candidates share their email by applying; a recruiter's address is never shown to candidates. */
const publicParticipant = ({ role, email, ...person }: any) => role === "seeker" ? { ...person, email } : person;
/** For a candidate: which job and company each chat is about, and their application for it. */
const aboutJobs = async (userId: string, conversations: Array<{ _id: Types.ObjectId; job_id?: Types.ObjectId; participants: unknown[] }>) => {
  const other = (conv: { participants: unknown[] }) => (conv.participants as Array<{ _id: Types.ObjectId; role?: string } | null>).find((p) => p && String(p._id) !== userId);
  const chats = conversations.filter((conv) => other(conv)?.role === "recruiter");
  if (!chats.length) return new Map<string, object>();
  const jobIds = chats.flatMap((conv) => conv.job_id ? [conv.job_id] : []), people = chats.map((conv) => other(conv)!._id);
  const [jobs, applications, own, members] = await Promise.all([
    Job.find({ _id: { $in: jobIds } }).select("title author companyId locationType salaryMin salaryMax salaryPeriod salaryCurrency").populate("company", "companyName companyLogo").lean(),
    Application.find({ applicant: userId, job_id: { $in: jobIds } }).select("job_id status isWithdrawn viewedAt").lean(),
    Company.find({ userId: { $in: people } }).select("userId companyName companyLogo").lean(),
    CompanyMember.find({ userId: { $in: people }, status: "active" }).select("userId companyId").populate("companyId", "companyName companyLogo").lean(),
  ]);
  const jobById = new Map(jobs.map((job) => [String(job._id), job as typeof job & { company?: object }])), applied = new Map(applications.map((row) => [String(row.job_id), row]));
  const companyOf = new Map<string, unknown>([...members.map((row) => [String(row.userId), row.companyId] as const), ...own.map(({ userId: owner, ...row }) => [String(owner), row] as const)]);
  return new Map(chats.map((conv) => {
    const job = jobById.get(String(conv.job_id)), application = applied.get(String(conv.job_id));
    const { company, author: _author, companyId: _companyId, ...visible } = job || {} as NonNullable<typeof job>;
    return [String(conv._id), { company: company || companyOf.get(String(other(conv)!._id)), ...(job ? { job: visible } : {}),
      ...(application ? { application: { _id: application._id, status: application.status, isWithdrawn: application.isWithdrawn, viewedAt: application.viewedAt } } : {}) }];
  }));
};
/** For the hiring team: the job each chat is about, and the application to open for it. */
const aboutPeople = async (userId: string, conversations: Array<{ _id: Types.ObjectId; job_id?: Types.ObjectId; participants: unknown[] }>) => {
  const chats = conversations.flatMap((conv) => { const other = (conv.participants as Array<{ _id: Types.ObjectId; role?: string } | null>).find((p) => p && String(p._id) !== userId); return conv.job_id && other?.role === "seeker" ? [{ id: conv._id, job: conv.job_id, person: other._id }] : []; });
  if (!chats.length) return new Map<string, object>();
  const [jobs, applications] = await Promise.all([Job.find({ _id: { $in: chats.map((row) => row.job) } }).select("title").lean(),
    Application.find({ applicant: { $in: chats.map((row) => row.person) }, job_id: { $in: chats.map((row) => row.job) }, isWithdrawn: { $ne: true } }).select("job_id applicant status").lean()]);
  return new Map(chats.map((row) => {
    const job = jobs.find((item) => String(item._id) === String(row.job)), application = applications.find((item) => String(item.job_id) === String(row.job) && String(item.applicant) === String(row.person));
    return [String(row.id), { ...(job ? { job: { _id: job._id, title: job.title } } : {}), ...(application ? { application: { _id: application._id, status: application.status } } : {}) }];
  }));
};
const getUserConversationsService = async (userId: string, limit = 100) => {
  assertId(userId, "user ID");
  const conversations = await Conversation.find({ participants: userId, hiddenFor: { $ne: userId } })
    .populate("participants", "name email image role")
    .populate("lastMessage", "content senderId createdAt attachments").sort({ updatedAt: -1 }).limit(limit).lean();
  const unread = await Message.aggregate([
    { $match: { receiverId: new Types.ObjectId(userId), isRead: false, conversationId: { $in: conversations.map((conv) => conv._id) } } },
    { $group: { _id: "$conversationId", count: { $sum: 1 } } },
  ]);
  const counts = new Map(unread.map((row) => [String(row._id), row.count as number]));
  const about = new Map([...await aboutJobs(userId, conversations), ...await aboutPeople(userId, conversations)]);
  return conversations.map((conv) => {
    const last = conv.lastMessage as any;
    return { ...conv, participants: conv.participants.filter((p: any) => p?._id && String(p._id) !== userId).map(publicParticipant),
      lastMessage: last ? (last.content || "Sent an attachment").slice(0, 120) : undefined,
      lastMessageAt: last?.createdAt, lastMessageSenderId: last?.senderId, unreadCount: counts.get(String(conv._id)) || 0, about: about.get(String(conv._id)) };
  });
};
const findConversationByTwoUsers = (id1: string, id2: string) =>
  Conversation.findOne({ participants: { $all: [id1, id2], $size: 2 } }).populate("participants", "name image");
export default { ensureParticipant, assertCanMessage, findConversationByParticipantsService, createConversationService,
  deleteConversationService, getUserConversationsService, findConversationByTwoUsers };
