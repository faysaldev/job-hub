import mongoose, { Schema, Types } from "mongoose";
export interface IHiringEvent { _id: Types.ObjectId; title: string; description: string; startsAt: Date; endsAt: Date; status: "draft" | "published" | "cancelled"; createdBy: Types.ObjectId; createdAt: Date; updatedAt: Date;
  /** Without one, there is room for every company. */ maxBooths?: number; /** Where the event is planned; everyone else sees their own time. */ timeZone?: string; tellCompanies?: boolean }
/** A closed booth stays on record: it was counted against the month's plan, and may open again. */
export interface IEventBooth { _id: Types.ObjectId; eventId: Types.ObjectId; companyId: Types.ObjectId; headline: string; description?: string; jobIds: Types.ObjectId[]; closed: boolean; openedBy: Types.ObjectId; reminded?: string[]; createdAt: Date }
export interface IEventRegistration { _id: Types.ObjectId; eventId: Types.ObjectId; userId: Types.ObjectId; reminded?: string[]; createdAt: Date }
export interface IEventMessage { _id: Types.ObjectId; eventId: Types.ObjectId; boothId: Types.ObjectId; userId: Types.ObjectId; name: string; staff: boolean; text: string; hiddenBy?: Types.ObjectId; createdAt: Date }
const id = (ref: string) => ({ type: Schema.Types.ObjectId, ref, required: true });
const reminded = { type: [String], default: undefined, select: false };

const eventSchema = new Schema<IHiringEvent>({ title: { type: String, required: true, maxlength: 140 }, description: { type: String, required: true, maxlength: 5000 },
  startsAt: { type: Date, required: true }, endsAt: { type: Date, required: true }, status: { type: String, enum: ["draft", "published", "cancelled"], default: "draft" }, maxBooths: { type: Number, min: 1, max: 200 }, timeZone: { type: String, maxlength: 60 }, tellCompanies: Boolean, createdBy: id("User") }, { timestamps: true });
eventSchema.index({ status: 1, startsAt: 1 });
const boothSchema = new Schema<IEventBooth>({ eventId: id("HiringEvent"), companyId: id("Company"), headline: { type: String, required: true, maxlength: 140 }, description: { type: String, maxlength: 2000 },
  jobIds: [{ type: Schema.Types.ObjectId, ref: "Job" }], closed: { type: Boolean, default: false }, openedBy: id("User"), reminded }, { timestamps: true });
boothSchema.index({ eventId: 1, companyId: 1 }, { unique: true });
boothSchema.index({ companyId: 1, createdAt: -1 });
const registrationSchema = new Schema<IEventRegistration>({ eventId: id("HiringEvent"), userId: id("User"), reminded }, { timestamps: { createdAt: true, updatedAt: false } });
registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });
registrationSchema.index({ userId: 1 });
const messageSchema = new Schema<IEventMessage>({ eventId: id("HiringEvent"), boothId: id("EventBooth"), userId: id("User"), name: { type: String, required: true, maxlength: 160 }, staff: { type: Boolean, required: true },
  text: { type: String, required: true, maxlength: 1000 }, hiddenBy: { type: Schema.Types.ObjectId, ref: "User" } }, { timestamps: { createdAt: true, updatedAt: false } });
messageSchema.index({ boothId: 1, _id: -1 });
messageSchema.index({ userId: 1 });
export const EventBooth = mongoose.model<IEventBooth>("EventBooth", boothSchema);
export const EventRegistration = mongoose.model<IEventRegistration>("EventRegistration", registrationSchema);
export const EventMessage = mongoose.model<IEventMessage>("EventMessage", messageSchema);
export default mongoose.model<IHiringEvent>("HiringEvent", eventSchema);
