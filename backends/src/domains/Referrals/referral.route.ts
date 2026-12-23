import { Response, Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, optionalAuth, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import * as service from "./referral.services";

const router = Router();
const body = z.object({ jobId: z.string().refine((value) => Types.ObjectId.isValid(value), "Invalid job ID") });
const handle = (message: string, run: (req: ProtectedRequest) => Promise<unknown>) => asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.status(200).json(response({ message, status: "OK", statusCode: 200, data: await run(req) }));
});
const member = [authMiddleware, requireRoles("seeker", "recruiter")] as const;
router.post("/", ...member, validate(body), rateLimit(60, 3600, "referral"), handle("Referral link ready", (req) => service.createLink(req.user!._id, req.body.jobId)));
router.get("/mine", ...member, handle("Your referrals", async (req) => ({ referrals: await service.myReferrals(req.user!._id) })));
router.get("/company", authMiddleware, requireRoles("recruiter"), handle("Referrals to your jobs", (req) => service.companyReferrals(req.user!._id)));
router.post("/:code/visit", optionalAuth, validate(body), rateLimit(20, 3600, "referral-visit", (req) => String(req.params.code)),
  handle("Visit recorded", (req) => service.recordVisit(req.params.code, req.body.jobId, req.user?._id)));
export default router;
