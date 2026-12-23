import { Response, Router } from "express";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { authMiddleware, optionalAuth, requireRoles } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate, { validateQuery } from "../../middlewares/validation.middleware";
import { ProtectedRequest } from "../../types/protected-request";
import * as service from "./event.services";
import { boothInput, eventInput, eventStatus, messageInput, messageQuery } from "./event.validation";

const router = Router();
const handle = (message: string, run: (req: ProtectedRequest) => Promise<unknown>, code = 200) => asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.status(code).json(response({ message, status: "OK", statusCode: code, data: await run(req) }));
});
const only = (...roles: Array<"seeker" | "recruiter" | "admin">) => [authMiddleware, requireRoles(...roles)] as const;
router.get("/", optionalAuth, handle("Events", async (req) => ({ events: await service.listEvents(req.user) })));
router.get("/manage", ...only("admin"), handle("All events", async () => ({ events: await service.manageEvents() })));
router.post("/", ...only("admin"), validate(eventInput), handle("Event saved as a draft", (req) => service.createEvent(req.user!._id, req.body), 201));
router.get("/booths/:id/messages", authMiddleware, validateQuery(messageQuery), handle("Messages", (req) => service.boothMessages(req.params.id, req.user!, messageQuery.parse(req.query).before)));
router.post("/booths/:id/messages", ...only("seeker", "recruiter"), validate(messageInput), rateLimit(20, 60, "booth-message"), handle("Message sent", (req) => service.postMessage(req.params.id, req.user!, req.body.text), 201));
router.delete("/messages/:id", authMiddleware, handle("Message removed", (req) => service.removeMessage(req.params.id, req.user!)));
router.get("/:id", optionalAuth, handle("Event", (req) => service.eventDetails(req.params.id, req.user)));
router.put("/:id", ...only("admin"), validate(eventInput), handle("Event saved", (req) => service.updateEvent(req.user!._id, req.params.id, req.body)));
router.patch("/:id", ...only("admin"), validate(eventStatus), handle("Event updated", (req) => service.setEventStatus(req.user!._id, req.params.id, req.body.status)));
router.post("/:id/register", ...only("seeker"), rateLimit(60, 3600, "event-register"), handle("You have joined this event", (req) => service.register(req.params.id, req.user!._id), 201));
router.delete("/:id/register", ...only("seeker"), handle("You have left this event", (req) => service.unregister(req.params.id, req.user!._id)));
router.put("/:id/booth", ...only("recruiter"), validate(boothInput), handle("Booth saved", (req) => service.saveBooth(req.params.id, req.user!._id, req.body)));
router.delete("/:id/booth", ...only("recruiter"), handle("Booth closed", (req) => service.closeBooth(req.params.id, req.user!._id)));
export default router;
