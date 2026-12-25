import { Router } from "express";
import controller from "./application.controller";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import validate from "../../middlewares/validation.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import { createApplicationValidation, applicationStatusValidation, atsActionValidation, bulkActionValidation } from "./application.validation";

const router = Router();
router.post("/", authMiddleware, requireRoles("seeker"), validate(createApplicationValidation), controller.createApplication);
router.get("/", authMiddleware, requireRoles("seeker"), controller.getUserApplications);
router.get("/recruiter", authMiddleware, requireRoles("recruiter", "admin"), controller.getRecruiterApplications);
router.get("/recruiter/:applicationId", authMiddleware, requireRoles("recruiter", "admin"), controller.getApplicantPage);
router.get("/:applicationId", authMiddleware, requireRoles("seeker"), controller.getOwnApplication);
router.post("/bulk", authMiddleware, requireRoles("recruiter"), rateLimit(20, 10 * 60, "applications-bulk"), validate(bulkActionValidation), controller.bulk);
router.patch("/:applicationId", authMiddleware, validate(atsActionValidation), controller.updateATS);
router.put("/:applicationId/status", authMiddleware, requireRoles("recruiter", "admin"), validate(applicationStatusValidation), controller.updateApplicationStatus);
router.delete("/:applicationId", authMiddleware, requireRoles("seeker"), controller.deleteApplication);
export default router;
