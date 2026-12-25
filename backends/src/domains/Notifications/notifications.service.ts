import { Types } from "mongoose";
import Notification from "./notifications.model";
import { INotification } from "./notifications.model";
import { enqueueNoticeEmail } from "../../lib/mail.outbox";
import { queuePush } from "./push.services";
import { emitToUser, getIO } from "../../config/realtime";

/** Push to the receiver's open tabs. The stored row is the source of truth, so a
 * missing socket server (scheduler, scripts) or a dropped packet is harmless. */
const pushLive = async (notification: INotification) => {
  try {
    if (!getIO()) return;
    const receiver = String(notification.receiver);
    // Populate a copy: the caller may still read the plain sender ID.
    const live = await Notification.findById(notification._id).populate("sender", "name image").lean();
    if (live) emitToUser(receiver, "notification:new", { notification: live });
  } catch (error) { console.error("Live notification failed", error); }
};

/**
 * Create a new notification
 */
export const createNotification = async (input: {
  title: string; link: string; sender: string | Types.ObjectId;
  receiver: string | Types.ObjectId; dedupeKey?: string;
  /** Also email the receiver, subject to their email preferences. */
  email?: { subject?: string; body: string; purpose?: "activity" | "job-alert" };
}): Promise<INotification> => {
  const { email, ...fields } = input;
  try {
    const notification = await Notification.create(fields);
    void pushLive(notification);
    queuePush(notification);
    if (email) {
      try {
        await enqueueNoticeEmail({ userId: input.receiver, purpose: email.purpose || "activity",
          subject: email.subject || input.title, body: email.body, link: input.link });
      } catch (error) { console.error("Notification email could not be queued", error); }
    }
    return notification;
  }
  catch (error: any) {
    if (error?.code === 11000 && input.dedupeKey) {
      const previous = await Notification.findOne({ dedupeKey: input.dedupeKey }).select("+dedupeKey");
      if (previous) return previous;
    }
    throw error;
  }
};

/**
 * Get all notifications for a specific user
 */
export const getUserNotifications = async (
  userId: string | Types.ObjectId,
  page: number = 1,
  limit: number = 10,
  includeDeleted: boolean = false,
  unreadOnly = false
): Promise<{
  notifications: INotification[];
  total: number;
  unread: number;
  page: number;
  limit: number;
  totalPages: number;
}> => {
  try {
    const skip = (page - 1) * limit;

    const query: any = { receiver: userId };
    if (!includeDeleted) {
      query.isDeleted = { $ne: true }; // Use $ne to check for not true or undefined
    }
    if (unreadOnly) query.isRead = false;

    const notifications = await Notification.find(query)
      .populate("sender", "name image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const [total, unread] = await Promise.all([Notification.countDocuments(query),
      Notification.countDocuments({ receiver: userId, isRead: false, isDeleted: { $ne: true } })]);

    return {
      notifications,
      total,
      unread,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Get all unread notifications for a specific user
 */
export const getUserUnreadNotifications = async (
  userId: string | Types.ObjectId
): Promise<INotification[]> => {
  try {
    return await Notification.find({
      receiver: userId,
      isRead: false,
      isDeleted: { $ne: true },
    })
      .populate("sender", "name image")
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

/**
 * Mark a notification as read
 */
export const markAsRead = async (
  notificationId: string | Types.ObjectId,
  userId: string | Types.ObjectId
): Promise<INotification | null> => {
  try {
    return await Notification.findOneAndUpdate(
      { _id: notificationId, receiver: userId },
      { isRead: true, readAt: new Date() },
      { returnDocument: "after" }
    );
  } catch (error) {
    throw error;
  }
};

/**
 * Mark all notifications as read for a user
 */
export const markAllAsRead = async (
  userId: string | Types.ObjectId
): Promise<{ modifiedCount: number }> => {
  try {
    const result = await Notification.updateMany(
      { receiver: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    return { modifiedCount: result.modifiedCount };
  } catch (error) {
    throw error;
  }
};

/**
 * Delete a notification (soft delete)
 */
export const deleteNotification = async (
  notificationId: string | Types.ObjectId,
  userId: string | Types.ObjectId
): Promise<INotification | null> => {
  try {
    return await Notification.findOneAndUpdate(
      { _id: notificationId, receiver: userId },
      { isDeleted: true, deletedAt: new Date() },
      { returnDocument: "after" }
    );
  } catch (error) {
    throw error;
  }
};

/**
 * Permanently delete notifications
 */
export const permanentDeleteNotification = async (
  notificationId: Types.ObjectId,
  userId: Types.ObjectId
): Promise<boolean> => {
  try {
    const result = await Notification.deleteOne({
      _id: notificationId,
      receiver: userId,
    });
    return result.deletedCount === 1;
  } catch (error) {
    throw error;
  }
};

/**
 * Get count of unread notifications for a user
 */
export const getUnreadNotificationCount = async (
  userId: string | Types.ObjectId
): Promise<number> => {
  try {
    return await Notification.countDocuments({
      receiver: userId,
      isRead: false,
      isDeleted: { $ne: true },
    });
  } catch (error) {
    throw error;
  }
};
