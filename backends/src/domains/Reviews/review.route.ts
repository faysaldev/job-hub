import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate, { validateQuery } from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import * as service from "./review.services";
import { createReview, listReviews, replyInput, updateReview } from "./review.validation";

const router = Router();
const send = (res: Response, message: string, data: unknown, code = 200) =>
  res.status(code).json(response({ message, status: "OK", statusCode: code, data }));
const seeker = [authMiddleware, requireRoles("seeker")] as const;
const employer = [authMiddleware, requireRoles("recruiter")] as const;
const writes = rateLimit(10, 24 * 3600, "review-write");

router.get("/company/:companyId", validateQuery(listReviews), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Reviews retrieved", await service.companyReviews(req.params.companyId, listReviews.parse(req.query)))));
router.get("/mine", ...seeker, asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Your reviews", { reviews: await service.myReviews(req.user!._id) })));
router.post("/", ...seeker, validate(createReview), writes, asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Sent for approval", await service.createReview(req.user!._id, req.body), 201)));
router.put("/:id", ...seeker, validate(updateReview), writes, asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Sent for approval", await service.updateReview(req.user!._id, req.params.id, req.body))));
router.delete("/:id", ...seeker, asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Review deleted", await service.deleteReview(req.user!._id, req.params.id))));
router.put("/:id/reply", ...employer, validate(replyInput), rateLimit(60, 3600, "review-reply"), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Reply saved", await service.saveReply(req.user!._id, req.params.id, req.body.text))));
router.delete("/:id/reply", ...employer, asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Reply removed", await service.saveReply(req.user!._id, req.params.id))));
export default router;
