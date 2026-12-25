import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import { readAppearance, saveAppearance } from "./appearance.services";
import { appearanceInput } from "./appearance.validation";

const router = Router();
const ok = (res: Response, data: object, message: string) => res.json(response({ message, status: "OK", statusCode: 200, data }));

// Public: every page needs it before anyone signs in.
router.get("/", asyncHandler(async (_req: ProtectedRequest, res: Response) => { res.set("Cache-Control", "no-cache"); ok(res, await readAppearance(), "Appearance retrieved"); }));
router.put("/", authMiddleware, requireRoles("admin"), rateLimit(30, 60, "admin-action"), validate(appearanceInput), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  ok(res, await saveAppearance(req.user!._id, appearanceInput.parse(req.body), req.res?.locals?.requestId as string | undefined), "Appearance saved")));
export default router;
