import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import MailOutbox from "../../lib/mail.outbox.model";
import Application from "../Applications/application.model";
import Asset from "../Asset/asset.model";
import AuthSession from "../Auth/auth.session.model";
import { revokeAllSessions } from "../Auth/auth.token.services";
import BillingInvoice from "../Billing/billing.invoice.model";
import { cancelBillingForOwner } from "../Billing/billing.service";
import CompanyMember from "../Company/company.member.model";
import Company from "../Company/company.model";
import Conversation from "../Conversations/conversations.model";
import Contact from "../Generals/contact.model";
import Interview from "../Interviews/interviews.model";
import Job from "../Jobs/job.model";
import jobService from "../Jobs/job.services";
import Message from "../Messages/message.model";
import Notification from "../Notifications/notifications.model";
import Report from "../Operations/operations.report.model";
import Review from "../Reviews/review.model";
import { eraseReviewsOf } from "../Reviews/review.services";
import Follow from "../SavedJobs/company-follow.model";
import SavedJob from "../SavedJobs/savedjob.model";
import SavedSearch from "../SavedJobs/savedsearch.model";
import ActivityLog from "../Seeker/activity.model";
import CompanyCandidate from "../Seeker/company-candidate.model";
import Seeker from "../Seeker/seeker.model";
import Template from "../Templates/template.model";
import PushSubscription from "../Notifications/push.model";
import Invite from "../Interviews/interview.invite.model";
import ReferralLink from "../Referrals/referral.model";
import SkillTest, { TestAttempt } from "../SkillTests/skill-test.model";
import TalentOffer from "../Talent/talent.model";
import { EventBooth, EventMessage, EventRegistration } from "../Events/event.model";
import User from "./user.model";

/** Days between closing an account and permanently removing its data. */
export const erasureDelayDays = () => {
  const days = Number(process.env.ACCOUNT_ERASURE_DAYS ?? 30);
  return Number.isFinite(days) && days >= 0 ? days : 30;
};

/** Close an account now: stop billing, sign out everywhere, hide profile and jobs.
 * Its personal data is erased by eraseClosedAccounts once the waiting period ends. */
export const closeAccount = async (userId: string) => {
  await cancelBillingForOwner(userId);
  await User.updateOne({ _id: userId }, { $set: { isDeleted: true, deletedAt: new Date() } });
  await revokeAllSessions(userId);
  await jobService.setOwnerUnavailable(userId, true);
  await jobService.clearJobCache();
  return { erasedAfterDays: erasureDelayDays() };
};

const eraseAccount = async (userId: Types.ObjectId, email: string) => {
  const now = new Date();
  const seeker = await Seeker.findOne({ userId }).select("_id").lean();
  if (seeker) await CompanyCandidate.deleteMany({ seekerId: seeker._id });
  await Promise.all([
    Seeker.deleteOne({ userId }), ActivityLog.deleteMany({ userId }), SavedJob.deleteMany({ userId }),
    SavedSearch.deleteMany({ userId }), Follow.deleteMany({ userId }), MailOutbox.deleteMany({ userId }),
    Notification.deleteMany({ $or: [{ receiver: userId }, { sender: userId }] }),
    AuthSession.deleteMany({ userId }), PushSubscription.deleteMany({ userId }), TestAttempt.deleteMany({ userId }), TalentOffer.deleteMany({ userId }), EventRegistration.deleteMany({ userId }), EventMessage.deleteMany({ userId }), ReferralLink.deleteMany({ referrerId: userId }),
    Invite.deleteMany({ $or: [{ interviewee: userId }, { interviewer: userId }, { createdBy: userId }] }),
    Application.updateMany({ "referral.referrerId": userId }, { $unset: { referral: "" } }, { timestamps: false }),
    User.updateMany({ blockedUsers: userId }, { $pull: { blockedUsers: userId } }),
  ]);
  // Employers keep the fact and outcome of an application, but nothing the person wrote or uploaded.
  await Application.updateMany({ applicant: userId, status: { $nin: ["hired", "rejected"] }, isWithdrawn: { $ne: true } },
    { $set: { isWithdrawn: true, withdrawnAt: now } });
  await Application.updateMany({ applicant: userId }, { $set: { resume_url: "erased", internalNotes: [] },
    $unset: { cover_letter: "", offer: "", rejection_note: "", employer_message: "", screeningAnswers: "", screeningFlagged: "" } });
  await Application.updateMany({ applicant: userId, "stageHistory.0": { $exists: true } }, { $unset: { "stageHistory.$[].note": "" } });
  const involved = { $or: [{ interviewee: userId }, { interviewer: userId }] };
  await Interview.updateMany({ ...involved, status: "scheduled" }, { $set: { status: "cancelled" } });
  await Interview.updateMany({ interviewee: userId }, { $unset: { note: "", scorecard: "", meet_link: "" } });
  await Message.updateMany({ senderId: userId }, { $set: { content: "This message was removed.", attachments: [] } });
  await Conversation.updateMany({ participants: userId }, { $addToSet: { hiddenFor: userId } }, { timestamps: false });
  await Contact.updateMany({ email }, { $set: { fullName: "Deleted user", email: "deleted@deleted.invalid", message: "Removed" } });

  await eraseReviewsOf(userId);

  const company = await Company.findOne({ userId }).select("_id").lean();
  if (company) {
    // Invoices and payment records are kept: they are financial documents of the business.
    const jobIds = await Job.distinct("_id", { $or: [{ companyId: company._id }, { author: userId }] });
    await Interview.updateMany({ job_id: { $in: jobIds }, status: "scheduled" }, { $set: { status: "cancelled" } });
    await Job.updateMany({ _id: { $in: jobIds } }, { $set: { isDeleted: true, isActive: false, status: "closed" },
      $unset: { pendingDraft: "", bannerUrl: "" } });
    await Promise.all([CompanyMember.deleteMany({ companyId: company._id }), Template.deleteMany({ companyId: company._id }), Follow.deleteMany({ companyId: company._id }),
      CompanyCandidate.deleteMany({ companyId: company._id }), Review.deleteMany({ companyId: company._id }),
      SkillTest.deleteMany({ companyId: company._id }), TestAttempt.deleteMany({ companyId: company._id }), Invite.deleteMany({ companyId: company._id }),
      TalentOffer.deleteMany({ companyId: company._id }), EventBooth.deleteMany({ companyId: company._id })]);
    await Company.updateOne({ _id: company._id }, { $set: { companyName: "Closed company", careersEnabled: false },
      $unset: { companyLogo: "", website: "", description: "", companyLocation: "", careersSlug: "", careersHeadline: "",
        careersDescription: "", verification: "", startup: "", reviewStats: "" } });
  }
  await CompanyMember.deleteMany({ $or: [{ userId }, { email }] });
  // A teammate's uploads for an employer that is still open stay with that employer.
  await Asset.updateMany({ $or: [{ owner: userId, ...(company ? {} : { kind: { $nin: ["company-logo", "job-banner", "offer-letter"] } }) },
    ...(company ? [{ companyId: company._id }] : [])] }, { $set: { purgeAt: now } });

  // Last: marks the work complete, and frees the email address and phone number for a new account.
  await User.updateOne({ _id: userId }, { $set: { name: "Deleted user", email: `deleted-${userId}@deleted.invalid`,
    phoneNumber: `deleted-${userId}`, image: "", password: await bcrypt.hash(randomBytes(32).toString("hex"), 12),
    isEmailVerified: false, erasedAt: now },
    $unset: { blockedUsers: "", fcmToken: "", suspensionReason: "", verificationCodeHash: "", resetCodeHash: "", oneTimeCode: "" } });
};

/** Scheduled. Every step can be repeated, so an interrupted run is simply finished by the next one.
 * Accounts closed before `deletedAt` existed are left alone. */
export const eraseClosedAccounts = async (now = new Date()) => {
  const due = await User.find({ isDeleted: true, erasedAt: { $exists: false },
    deletedAt: { $lte: new Date(now.getTime() - erasureDelayDays() * 86400_000) } }).select("email").limit(50).lean();
  let erased = 0;
  for (const user of due) {
    try { await eraseAccount(user._id, user.email); erased++; }
    catch (error) { console.error(`Account erasure failed for ${user._id}`, error); }
  }
  return erased;
};

/** Everything held about one person. Private notes and scorecards written by employers are left out,
 * as the app never shows them to candidates; files are listed and can be downloaded in the app. */
export const exportAccount = async (userId: string) => {
  const user = await User.findOne({ _id: userId, isDeleted: { $ne: true } })
    .select("name email phoneNumber role image isEmailVerified emailPreferences createdAt updatedAt").lean();
  if (!user) throw new AppError("User not found", 404);
  const company = await Company.findOne({ userId }).lean();
  const [profile, applications, interviews, messages, savedJobs, savedSearches, followedCompanies, notifications,
    activity, files, memberships, reports, support, jobs, invoices, templates, reviews, skillTests, interviewInvites,
    referrals, companyTests, offersToTalk, events, eventMessages, companyOffers, companyBooths] = await Promise.all([
    Seeker.findOne({ userId }).lean(),
    Application.find({ applicant: userId }).select("-internalNotes -stageHistory.note -rejection_note").populate("job_id", "title").lean(),
    Interview.find({ $or: [{ interviewee: userId }, { interviewer: userId }] }).select("-scorecard").populate("job_id", "title").lean(),
    Message.find({ $or: [{ senderId: userId }, { receiverId: userId }] }).sort({ createdAt: 1 }).lean(),
    SavedJob.find({ userId }).populate("jobId", "title").lean(), SavedSearch.find({ userId }).lean(),
    Follow.find({ userId }).populate("companyId", "companyName").lean(),
    Notification.find({ receiver: userId }).select("title link isRead createdAt").lean(),
    ActivityLog.find({ userId }).lean(),
    Asset.find({ owner: userId, status: "ready" }).select("kind fileName mimeType size createdAt").lean(),
    CompanyMember.find({ userId }).select("companyId role status joinedAt").lean(),
    Report.find({ reporterId: userId }).select("targetKind category description status createdAt").lean(),
    Contact.find({ email: user.email }).select("fullName email department subject message createdAt").lean(),
    company ? Job.find({ $or: [{ companyId: company._id }, { author: userId }] }).select("+screeningQuestions.knockout").lean() : [],
    company ? BillingInvoice.find({ companyId: company._id }).select("amountPaidCents currency paidAt periodEnd planKey").lean() : [],
    company ? Template.find({ companyId: company._id }).lean() : [],
    Review.find({ authorId: userId }).select("-moderation.reviewedBy -reply.by").populate("companyId", "companyName").lean(),
    TestAttempt.find({ userId }).select("title skill status score passed startedAt submittedAt createdAt +answers questions.text questions.options").lean(),
    Invite.find({ interviewee: userId }).select("-interviewer -createdBy").populate("job_id", "title").lean(),
    ReferralLink.find({ referrerId: userId }).select("code clicks createdAt jobId").populate("jobId", "title").lean(),
    company ? SkillTest.find({ companyId: company._id }).select("+questions.correct").lean() : [],
    TalentOffer.find({ userId }).select("-sentBy -seekerId -userId -seen").populate("companyId", "companyName").lean(),
    EventRegistration.find({ userId }).select("eventId createdAt").populate("eventId", "title startsAt").lean(),
    EventMessage.find({ userId }).select("eventId text createdAt").lean(),
    // Without who they went to: some of those people never accepted.
    company ? TalentOffer.find({ companyId: company._id }).select("-seekerId -userId -sentBy").lean() : [],
    company ? EventBooth.find({ companyId: company._id }).lean() : [],
  ]);
  return { exportedAt: new Date().toISOString(), account: user, profile, applications, interviews, messages, savedJobs,
    savedSearches, followedCompanies, notifications, activity, files, teamMemberships: memberships, reports, reviews, skillTests, interviewInvites, referrals, offersToTalk, events, eventMessages,
    supportRequests: support, ...(company ? { company, jobs, invoices, templates, companyTests, companyOffers, companyBooths } : {}) };
};
