import { Request, Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { salaryInsights } from "../Jobs/job.salary";
import generalController from "./general.controller";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import validate, { validateQuery } from "../../middlewares/validation.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import generalValidation from "./general.validation";
import { response } from "../../lib/response";
import { SKILL_NAMES } from "../../lib/skills";

const router = Router();

// Get header stats (Saved jobs, Unread notifications)
router.get("/header-stats", authMiddleware, generalController.getHeaderStats);

// One public read for the home page (top jobs + category counts).
router.get("/discovery", generalController.getDiscovery);

// The shared skill names, for suggestions while typing.
router.get("/skills", (_req, res) => {
  res.set("Cache-Control", "public, max-age=3600")
    .json(response({ message: "Skills retrieved", status: "OK", statusCode: 200, data: SKILL_NAMES }));
});

// Pay advertised on this site; figures appear once a role has enough jobs.
router.get("/salary-insights", validateQuery(generalValidation.salaryInsights), asyncHandler(async (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=600")
    .json(response({ message: "Salary insights retrieved", status: "OK", statusCode: 200, data: await salaryInsights(generalValidation.salaryInsights.parse(req.query)) }));
}));

// Get job category statistics
router.get("/category-stats", generalController.getCategoryStats);

// Get job subcategory statistics
router.get("/subcategory-stats", generalController.getSubcategoryStats);

// Get top jobs (Trending or Latest)
router.get("/top-jobs", generalController.getTopJobs);

// Get seeker dashboard stats
router.get(
  "/seeker-dashboard-stats",
  authMiddleware,
  requireRoles("seeker"),
  generalController.getSeekerDashboardStats,
);

// Get applied job IDs
router.get(
  "/applied-job-ids",
  authMiddleware,
  requireRoles("seeker"),
  generalController.getAppliedJobIds,
);

// Get saved job IDs
router.get("/saved-job-ids", authMiddleware, requireRoles("seeker"), generalController.getSavedJobIds);

// Submit contact form
router.post(
  "/contact",
  rateLimit(5, 15 * 60, "contact"),
  validate(generalValidation.contactFormValidation),
  generalController.submitContactForm,
);

// Get recruiter dashboard stats
router.get(
  "/recruiter-dashboard-stats",
  authMiddleware,
  requireRoles("recruiter"),
  generalController.getRecruiterDashboardStats,
);

export default router;
