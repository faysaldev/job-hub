import { Response, Router } from "express";
import { z } from "zod";
import notificationController from "./notifications.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import validate from "../../middlewares/validation.middleware";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { ProtectedRequest } from "../../types/protected-request";
import { publicPushKey, subscribePush, unsubscribePush } from "./push.services";

const router = Router();
const send = (res: Response, message: string, data: object) => res.status(200).json(response({ message, status: "OK", statusCode: 200, data }));

/**
 * GET /notifications/unread/count
 * Still a REST endpoint — used by the header stats query for the unread badge.
 * All other notification operations (list, mark-read, delete) are handled via
 * Socket.IO events to keep the UI fully real-time.
 */
router.get(
  "/unread/count",
  authMiddleware,
  notificationController.getUnreadNotificationCount,
);

// Notices on this phone or browser, also while JobHub is closed.
const endpoint = z.string().url().max(1000);
const base64url = (max: number) => z.string().min(8).max(max).regex(/^[A-Za-z0-9_-]+=*$/);
router.get("/push/key", authMiddleware, asyncHandler(async (_req: ProtectedRequest, res: Response) => send(res, "Push key", await publicPushKey())));
router.post("/push", authMiddleware, validate(z.object({ endpoint, keys: z.object({ p256dh: base64url(200), auth: base64url(100) }) })), rateLimit(60, 3600, "push"),
  asyncHandler(async (req: ProtectedRequest, res: Response) => send(res, "Notifications are on", await subscribePush(req.user!, req.body))));
router.delete("/push", authMiddleware, validate(z.object({ endpoint })),
  asyncHandler(async (req: ProtectedRequest, res: Response) => send(res, "Notifications are off", await unsubscribePush(req.user!._id, req.body.endpoint))));

export default router;
