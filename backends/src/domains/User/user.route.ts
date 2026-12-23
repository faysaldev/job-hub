import { Router } from "express";
import userController from "./user.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { legacyImageUpload } from "../../middlewares/fileUpload.middleware";
import { uploadLegacyImage } from "../Asset/asset.services";
import { asyncHandler } from "../../lib/errorsHandle";
import { rateLimit } from "../../middlewares/rateLimit.middleware";
import { exportAccount } from "./account.services";
import userService from "./user.services";
import { response } from "../../lib/response";
import { z } from "zod";
import { ProtectedRequest } from "../../types/protected-request";
import validate from "../../middlewares/validation.middleware";
import userValidator from "./user.validation";

const router = Router();

router.get("/self/in", authMiddleware, userController.userDetails);
router.patch(
  "/update",
  authMiddleware,
  legacyImageUpload.single("image"),
  asyncHandler(async (req: ProtectedRequest, _res, next) => {
    if (req.file) req.body.image = (await uploadLegacyImage(req.user!._id, "avatar", req.file)).url;
    next();
  }),
  userController.updateUser,
);
router.patch(
  "/change-password",
  authMiddleware,
  rateLimit(10, 15 * 60, "password-check"),
  validate(userValidator.changePasswordValidation),
  userController.changePassword,
);
router.delete(
  "/delete-profile",
  authMiddleware,
  rateLimit(10, 15 * 60, "password-check"),
  validate(userValidator.deleteProfileValidation),
  userController.deleteProfile,
);

// Everything JobHub holds about the signed-in person, as one JSON file.
router.get("/export", authMiddleware, rateLimit(5, 60 * 60, "data-export"), asyncHandler(async (req: ProtectedRequest, res) => {
  const data = await exportAccount(req.user!._id);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="jobhub-data-${new Date().toISOString().slice(0, 10)}.json"`);
  res.type("application/json").send(JSON.stringify(data, null, 2));
}));
router.get("/blocked", authMiddleware, asyncHandler(async (req: ProtectedRequest, res) => {
  res.json(response({ message: "Blocked people", status: "OK", statusCode: 200, data: await userService.listBlocked(req.user!._id) }));
}));
router.put("/blocked/:userId", authMiddleware, rateLimit(60, 60 * 60, "block-user"),
  validate(z.object({ blocked: z.boolean() })), asyncHandler(async (req: ProtectedRequest, res) => {
    const data = await userService.setBlocked(req.user!._id, req.params.userId, req.body.blocked);
    res.json(response({ message: data.blocked ? "Person blocked" : "Person unblocked", status: "OK", statusCode: 200, data }));
  }));

export default router;
