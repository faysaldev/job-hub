import webpush from "web-push";
import type { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { openText, sealText } from "../../lib/mail.outbox";
import AuthSession from "../Auth/auth.session.model";
import PushSubscription, { PushKeys } from "./push.model";

const MAX_PER_USER = 10;
// Browsers only ever hand out addresses at these services. Anything else could be used to make this server call an address of someone's choosing.
const SERVICES = [/^fcm\.googleapis\.com$/, /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)+notify\.windows\.com$/, /^(?:[a-z0-9-]+\.)*push\.apple\.com$/];
export const isPushEndpoint = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username && !url.password && SERVICES.some((host) => host.test(url.hostname));
  } catch { return false; }
};

type Keys = { publicKey: string; privateKey: string };
let cached: Keys | undefined;
/** VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY if set; otherwise a pair made once and shared by every server through the database. */
const signingKeys = async (): Promise<Keys> => {
  if (cached) return cached;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) return cached = { publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY };
  const read = async () => {
    const saved = await PushKeys.findById("vapid").lean();
    try { return saved && { publicKey: saved.publicKey, privateKey: openText(saved.privateKey) }; }
    catch {
      // MAIL_OUTBOX_KEY was changed. Addresses made with the old pair can never be used again; browsers sign up anew.
      await PushKeys.deleteOne({ _id: "vapid", privateKey: saved!.privateKey });
      await PushSubscription.deleteMany({});
      return null;
    }
  };
  const saved = await read();
  if (saved) return cached = saved;
  const made = webpush.generateVAPIDKeys();
  try { await PushKeys.create({ _id: "vapid", publicKey: made.publicKey, privateKey: sealText(made.privateKey) }); }
  catch (error) { if ((error as { code?: number }).code !== 11000) throw error; } // Another server was first: use its pair.
  return cached = (await read())!;
};
export const publicPushKey = async () => ({ publicKey: (await signingKeys()).publicKey });

export const subscribePush = async (user: { _id: string; sessionId: string }, input: { endpoint: string; keys: { p256dh: string; auth: string } }) => {
  if (!isPushEndpoint(input.endpoint)) throw new AppError("This browser's notification service is not supported", 400);
  // The address identifies one browser, so signing in there with another account moves it.
  await PushSubscription.findOneAndUpdate({ endpoint: input.endpoint }, { $set: { userId: user._id, sessionId: user.sessionId, keys: input.keys } },
    { upsert: true, runValidators: true });
  const extra = await PushSubscription.find({ userId: user._id }).sort({ updatedAt: -1 }).skip(MAX_PER_USER).select("_id").lean();
  if (extra.length) await PushSubscription.deleteMany({ _id: { $in: extra.map((row) => row._id) } });
  return { subscribed: true };
};
export const unsubscribePush = async (userId: string, endpoint: string) => {
  await PushSubscription.deleteOne({ userId, endpoint });
  return { subscribed: false };
};

const subject = () => {
  const site = (process.env.FRONTEND_URL || "").split(",")[0].trim();
  if (process.env.VAPID_SUBJECT) return process.env.VAPID_SUBJECT;
  return site.startsWith("https://") ? site : "mailto:notifications@example.com";
};
const send = async (notice: { _id: Types.ObjectId; title: string; link: string; receiver: Types.ObjectId }) => {
  const rows = await PushSubscription.find({ userId: notice.receiver }).lean();
  if (!rows.length) return;
  const active = new Set((await AuthSession.distinct("_id", { _id: { $in: rows.map((row) => row.sessionId) }, userId: notice.receiver,
    revokedAt: { $exists: false }, expiresAt: { $gt: new Date() } })).map(String));
  const ended = rows.filter((row) => !active.has(String(row.sessionId))).map((row) => row._id);
  const { publicKey, privateKey } = await signingKeys();
  const payload = JSON.stringify({ id: String(notice._id), title: notice.title.slice(0, 200), link: notice.link });
  await Promise.all(rows.filter((row) => active.has(String(row.sessionId))).map(async (row) => {
    try {
      await webpush.sendNotification({ endpoint: row.endpoint, keys: row.keys }, payload,
        { vapidDetails: { subject: subject(), publicKey, privateKey }, TTL: 86_400, timeout: 10_000 });
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // 404 and 410: the browser unsubscribed. 403: the address was made with another key pair.
      if (status && [403, 404, 410].includes(status)) ended.push(row._id);
      else console.error(`Push notice failed (${status || "no response"})`);
    }
  }));
  if (ended.length) await PushSubscription.deleteMany({ _id: { $in: ended } });
};
const pending = new Set<Promise<void>>();
/** Never awaited by the action that caused it. */
export const queuePush = (notice: Parameters<typeof send>[0]) => {
  const work: Promise<void> = send(notice).catch((error) => console.error("Push notice failed", error)).finally(() => pending.delete(work));
  pending.add(work);
};
/** For one-off scripts, which exit when their work is done. */
export const flushPush = async () => { await Promise.all(pending); };
