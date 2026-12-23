import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate, { validateQuery } from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import * as service from "./talent.services";
import { answerInput, offerInput, talentQuery } from "./talent.validation";

const router = Router();
const handle = (message: string, run: (req: ProtectedRequest) => Promise<unknown>, code = 200) => asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.status(code).json(response({ message, status: "OK", statusCode: code, data: await run(req) }));
});
const employer = [authMiddleware, requireRoles("recruiter")] as const, seeker = [authMiddleware, requireRoles("seeker")] as const;
router.get("/", ...employer, validateQuery(talentQuery), rateLimit(300, 3600, "talent-search"), handle("People open to offers", (req) => service.talentPool(req.user!._id, talentQuery.parse(req.query))));
router.get("/offers", ...employer, handle("Offers sent", (req) => service.companyOffers(req.user!._id)));
router.post("/offers", ...employer, validate(offerInput), rateLimit(60, 3600, "talent-offer"), handle("Offer sent", (req) => service.sendOffer(req.user!._id, req.body), 201));
router.delete("/offers/:id", ...employer, handle("Offer withdrawn", (req) => service.withdrawOffer(req.user!._id, req.params.id)));
router.get("/offers/mine", ...seeker, handle("Your offers", async (req) => ({ offers: await service.myOffers(req.user!._id) })));
router.post("/offers/:id/answer", ...seeker, validate(answerInput), handle("Answer sent", (req) => service.answerOffer(req.user!._id, req.params.id, req.body.answer)));
export default router;
