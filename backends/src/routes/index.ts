import { Router } from "express";
// Auth Service domains
import userRoutes from "../domains/User/user.route";
import authRoutes from "../domains/Auth/auth.route";
import jobSeekerRoutes from "../domains/Seeker/seeker.route";
import companyRoutes from "../domains/Company/company.route";
// Job Service domains
import jobRoutes from "../domains/Jobs/job.route";
import savedJobRoutes from "../domains/SavedJobs/savedjob.route";
// Application Service domains
import applicationRoutes from "../domains/Applications/application.route";
import reviewRoutes from "../domains/Reviews/review.route";
import eventRoutes from "../domains/Events/event.route";
import talentRoutes from "../domains/Talent/talent.route";
import referralRoutes from "../domains/Referrals/referral.route";
import skillTestRoutes from "../domains/SkillTests/skill-test.route";
import templateRoutes from "../domains/Templates/template.route";
import stripeRoutes from "../domains/Stripe/stripe.route";
import billingRoutes from "../domains/Billing/billing.route";
import interviewsRoute from "../domains/Interviews/interviews.route";
// Message Queue domains
import conversationsRoutes from "../domains/Conversations/conversations.route";
import messageRoutes from "../domains/Messages/message.route";
// Notification Service domains
import notificationRoutes from "../domains/Notifications/notifications.route";
// Asset Service domains
import assetRoutes from "../domains/Asset/asset.route";
// General Service domains
import generalRoutes from "../domains/Generals/general.route";
import operationsRoutes from "../domains/Operations/operations.route";
import appearanceRoutes from "../domains/Appearance/appearance.route";

// Initialize the router
const router = Router();

// Auth routes
router.use("/users", userRoutes);
router.use("/auth", authRoutes);
router.use("/job-seekers", jobSeekerRoutes);
router.use("/recruiter-company", companyRoutes);
// Job routes
router.use("/job", jobRoutes);
router.use("/saved-jobs", savedJobRoutes);
// Application routes
router.use("/applications", applicationRoutes);
router.use("/templates", templateRoutes);
router.use("/reviews", reviewRoutes);
router.use("/skill-tests", skillTestRoutes);
router.use("/referrals", referralRoutes);
router.use("/talent", talentRoutes);
router.use("/events", eventRoutes);
router.use("/stripe", stripeRoutes);
router.use("/billing", billingRoutes);
router.use("/interviews", interviewsRoute);
// Message routes
router.use("/conversations", conversationsRoutes);
router.use("/messages", messageRoutes);
// Notification routes
router.use("/notifications", notificationRoutes);
router.use("/assets", assetRoutes);
// General routes
router.use("/generals", generalRoutes);
router.use("/operations", operationsRoutes);
router.use("/appearance", appearanceRoutes);

export default router;
