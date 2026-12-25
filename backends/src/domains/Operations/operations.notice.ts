import type { Types } from "mongoose";
import { createNotification } from "../Notifications/notifications.service";
import User from "../User/user.model";

/** Tells every administrator that something waits for a decision. In the app only, never by email.
 * Each is their own sender, so no member's name or photo is shown with it. */
export const notifyAdmins = async (title: string, link: string, key: string) => {
  try {
    const admins = await User.distinct("_id", { role: "admin", isDeleted: { $ne: true }, suspendedAt: { $exists: false } }) as Types.ObjectId[];
    await Promise.all(admins.map((admin) => createNotification({ title: title.slice(0, 200), link, sender: admin, receiver: admin, dedupeKey: `${key}:${admin}`.slice(0, 160) })));
  } catch (error) { console.error("Admin notice failed", error); }
};
