import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import * as service from "./skill-test.services";
import { answersInput, sendInput, statusInput, testInput } from "./skill-test.validation";

const router = Router();
const handle = (message: string, run: (req: ProtectedRequest) => Promise<unknown>, code = 200) => asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.status(code).json(response({ message, status: "OK", statusCode: code, data: await run(req) }));
});
const seeker = [authMiddleware, requireRoles("seeker")] as const;
const author = [authMiddleware, requireRoles("recruiter", "admin")] as const;
const starts = rateLimit(30, 3600, "test-start");

router.get("/", handle("Skill tests", async () => ({ tests: await service.publishedTests() })));
router.get("/mine", ...seeker, handle("Your tests", (req) => service.myTests(req.user!._id)));
router.get("/attempts/:id", ...seeker, handle("Test", (req) => service.getAttempt(req.user!._id, req.params.id)));
router.post("/attempts/:id/start", ...seeker, starts, handle("Test started", (req) => service.startAttempt(req.user!._id, req.params.id)));
router.post("/attempts/:id/submit", ...seeker, validate(answersInput), handle("Test finished", (req) => service.submitAttempt(req.user!._id, req.params.id, req.body.answers)));
router.get("/manage", ...author, handle("Tests", async (req) => { const [tests, results] = await Promise.all([service.manageList(req.user!), service.latestResults(req.user!)]); return { tests, results }; }));
router.get("/manage/:id", ...author, handle("Test", (req) => service.manageOne(req.user!, req.params.id)));
router.post("/", ...author, validate(testInput), rateLimit(60, 3600, "test-write"), handle("Test saved", (req) => service.createTest(req.user!, req.body), 201));
router.put("/:id", ...author, validate(testInput), handle("Test saved", (req) => service.updateTest(req.user!, req.params.id, req.body)));
router.patch("/:id", ...author, validate(statusInput), handle("Test updated", (req) => service.setTestStatus(req.user!, req.params.id, req.body.status)));
router.post("/:id/start", ...seeker, starts, handle("Test started", (req) => service.startTest(req.user!._id, req.params.id)));
router.post("/:id/send", authMiddleware, requireRoles("recruiter"), validate(sendInput), rateLimit(60, 3600, "test-send"),
  handle("Test sent", (req) => service.sendTest(req.user!._id, req.params.id, req.body.applicationIds)));
export default router;
