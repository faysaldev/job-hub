import mongoose, { Schema, Types } from "mongoose";

/** One browser that agreed to show notices. Belongs to the sign-in it was made in, and ends with it. */
export interface IPushSubscription { _id: Types.ObjectId; userId: Types.ObjectId; sessionId: Types.ObjectId; endpoint: string; keys: { p256dh: string; auth: string }; createdAt: Date }
const schema = new Schema<IPushSubscription>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  sessionId: { type: Schema.Types.ObjectId, ref: "AuthSession", required: true, index: true },
  endpoint: { type: String, required: true, unique: true, maxlength: 1000 },
  keys: { p256dh: { type: String, required: true, maxlength: 200 }, auth: { type: String, required: true, maxlength: 100 } },
}, { timestamps: true });
export default mongoose.model<IPushSubscription>("PushSubscription", schema);

/** The key pair that signs pushes when none is set in the environment. The private half is stored encrypted. */
export const PushKeys = mongoose.model<{ _id: string; publicKey: string; privateKey: string }>("PushKeys", new Schema({
  _id: { type: String, required: true }, publicKey: { type: String, required: true }, privateKey: { type: String, required: true },
}, { timestamps: true }));
