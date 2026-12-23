import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import validate, { validateQuery } from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import type { TemplateKind } from "./template.model";
import service from "./template.services";
import { listTemplates, saveTemplate } from "./template.validation";

const router = Router();
const send = (res: Response, message: string, data: unknown, code = 200) =>
  res.status(code).json(response({ message, status: "OK", statusCode: code, data }));

router.get("/", authMiddleware, requireRoles("recruiter"), validateQuery(listTemplates), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Templates retrieved", await service.list(req.user!._id, req.query.kind as TemplateKind | undefined))));
router.post("/", authMiddleware, requireRoles("recruiter"), validate(saveTemplate), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Template saved", await service.create(req.user!._id, req.body), 201)));
router.put("/:id", authMiddleware, requireRoles("recruiter"), validate(saveTemplate), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Template saved", await service.update(req.user!._id, req.params.id, req.body))));
router.delete("/:id", authMiddleware, requireRoles("recruiter"), asyncHandler(async (req: ProtectedRequest, res: Response) =>
  send(res, "Template deleted", await service.remove(req.user!._id, req.params.id))));
export default router;
