import { AppError } from "../../lib/errors";
import { revokeAllSessions } from "../Auth/auth.token.services";
import User from "./user.model";
import { assertOwnedPublicImage } from "../Asset/asset.services";
import { closeAccount } from "./account.services";
import { assertId } from "../../lib/query";
import { updateProfileValidation } from "./user.validation";

const getAllUsers = async () => User.find({ isDeleted: { $ne: true } }).select("name role image").lean();
const userDetails = async (userId: string) => User.findOne({ _id: userId, isDeleted: { $ne: true } })
  .select("email name phoneNumber role image isEmailVerified emailPreferences").lean();
const updateUser = async (userId: string, data: unknown) => {
  const parsed = updateProfileValidation.parse(data);
  if (parsed.image) await assertOwnedPublicImage(parsed.image, userId, "avatar");
  const { emailPreferences, ...fields } = parsed;
  const changes: Record<string, unknown> = { ...fields };
  for (const [key, value] of Object.entries(emailPreferences || {})) changes[`emailPreferences.${key}`] = value;
  const user = await User.findOneAndUpdate({ _id: userId, isDeleted: { $ne: true } },
    { $set: changes }, { returnDocument: "after", runValidators: true });
  if (!user) throw new AppError("User not found", 404);
  return userDetails(userId);
};
const changePassword = async (userId: string, oldPassword: string, newPassword: string) => {
  const user = await User.findById(userId).select("+password");
  if (!user || user.isDeleted) throw new AppError("User not found", 404);
  if (!(await user.isPasswordMatch(oldPassword))) throw new AppError("Incorrect password", 400);
  user.password = newPassword;
  await user.save();
  await revokeAllSessions(userId);
  return {};
};
const deleteProfile = async (userId: string, password: string) => {
  const user = await User.findById(userId).select("+password");
  if (!user || user.isDeleted) throw new AppError("User not found", 404);
  if (!(await user.isPasswordMatch(password))) throw new AppError("Incorrect password", 400);
  if (user.role === "admin" && !(await User.exists({ _id: { $ne: user._id }, role: "admin", isDeleted: { $ne: true },
    suspendedAt: { $exists: false } }))) throw new AppError("The only administrator cannot be deleted", 409);
  return closeAccount(userId);
};
/** Blocking stops messages in both directions; existing messages stay readable. */
const setBlocked = async (userId: string, targetId: string, blocked: boolean) => {
  if (assertId(targetId, "user ID") === userId) throw new AppError("You cannot block yourself", 400);
  if (blocked) {
    if (!(await User.exists({ _id: targetId, role: { $ne: "admin" } }))) throw new AppError("User not found", 404);
    const updated = await User.updateOne({ _id: userId, "blockedUsers.999": { $exists: false } }, { $addToSet: { blockedUsers: targetId } });
    if (!updated.matchedCount) throw new AppError("You have reached the limit of blocked people", 409);
  } else await User.updateOne({ _id: userId }, { $pull: { blockedUsers: targetId } });
  return { userId: targetId, blocked };
};
const listBlocked = async (userId: string) => {
  const user = await User.findById(userId).select("+blockedUsers").populate("blockedUsers", "name image").lean();
  return user?.blockedUsers || [];
};
export default { getAllUsers, userDetails, updateUser, changePassword, deleteProfile, setBlocked, listBlocked };
