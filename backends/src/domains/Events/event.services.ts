import { Types } from "mongoose";
import { getIO } from "../../config/realtime";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { requireMonthlyAllowance, startOfMonth, withCompanyQuotaLock } from "../Billing/billing.entitlements";
import { activeOwnerFilter, companyForActor } from "../Company/company.access";
import Company from "../Company/company.model";
import Job from "../Jobs/job.model";
import { jobOwnerFilter, publicJobFilter } from "../Jobs/job.lifecycle";
import { createNotification } from "../Notifications/notifications.service";
import { recordAudit } from "../Operations/operations.services";
import User from "../User/user.model";
import HiringEvent, { EventBooth, EventMessage, EventRegistration, IHiringEvent } from "./event.model";
import type { BoothInput, EventInput } from "./event.validation";

const HOUR = 3_600_000, PAGE = 50;
export const boothRoom = (id: string) => `booth:${id}`;
export interface Viewer { _id: string; role: string; name?: string }
const phase = (event: Pick<IHiringEvent, "startsAt" | "endsAt">, now = Date.now()) => now < event.startsAt.getTime() ? "upcoming" : now < event.endsAt.getTime() ? "live" : "past";
const publicEvent = async (eventId: string) => {
  const event = await HiringEvent.findOne({ _id: assertId(eventId, "event ID"), status: "published" }).lean();
  if (!event) throw new AppError("Event not found", 404);
  return event;
};
/** The company a recruiter works for, or nothing: someone without one can still look around. */
const workspaceOf = async (viewer?: Viewer) => viewer?.role !== "recruiter" ? undefined : companyForActor(viewer._id, "applications").then(({ company }) => company, (error) => {
  if (error instanceof AppError && error.statusCode < 500) return undefined;
  throw error;
});
const openCompanies = async (ids: Types.ObjectId[]) => {
  const companies = await Company.find({ _id: { $in: ids } }).select("userId companyName companyLogo industry reviewStats").lean();
  const active = new Set((await User.distinct("_id", { _id: { $in: companies.map((company) => company.userId) }, ...activeOwnerFilter })).map(String));
  return new Map(companies.filter((company) => active.has(String(company.userId))).map(({ userId: _userId, ...company }) => [String(company._id), company]));
};

export const listEvents = async (viewer?: Viewer) => {
  const now = new Date();
  const [next, past] = await Promise.all([HiringEvent.find({ status: "published", endsAt: { $gt: now } }).sort({ startsAt: 1 }).limit(100).lean(), HiringEvent.find({ status: "published", endsAt: { $lte: now } }).sort({ startsAt: -1 }).limit(12).lean()]);
  const events = [...next, ...past], ids = events.map((event) => event._id);
  const [booths, mine] = await Promise.all([EventBooth.find({ eventId: { $in: ids }, closed: false }).select("eventId companyId").lean(), viewer?.role === "seeker" ? EventRegistration.distinct("eventId", { eventId: { $in: ids }, userId: viewer._id }) : []]);
  const companies = await openCompanies(booths.map((booth) => booth.companyId)), going = new Set(mine.map(String));
  return events.map(({ createdBy: _createdBy, ...event }) => ({ ...event, phase: phase(event), registered: going.has(String(event._id)),
    companies: booths.flatMap((booth) => String(booth.eventId) === String(event._id) && companies.has(String(booth.companyId)) ? [{ _id: String(booth.companyId), companyName: companies.get(String(booth.companyId))!.companyName, companyLogo: companies.get(String(booth.companyId))!.companyLogo }] : []) }));
};
/** How many people have the booth's chat open right now. Several windows of one person count once. */
const peopleAt = async (boothId: string) => {
  const sockets = await getIO()?.in(boothRoom(boothId)).fetchSockets().catch(() => []) ?? [];
  return new Set(sockets.flatMap((socket) => [...socket.rooms].filter((room) => room.startsWith("user:")))).size;
};
export const eventDetails = async (eventId: string, viewer?: Viewer) => {
  const { createdBy: _createdBy, ...event } = await publicEvent(eventId);
  const [booths, workspace, registered] = await Promise.all([EventBooth.find({ eventId: event._id }).select("companyId headline description jobIds closed").sort({ createdAt: 1 }).limit(200).lean(), workspaceOf(viewer),
    viewer?.role === "seeker" ? EventRegistration.exists({ eventId: event._id, userId: viewer._id }) : null]);
  const companies = await openCompanies(booths.map((booth) => booth.companyId));
  const jobs = new Map((await Job.find({ _id: { $in: booths.flatMap((booth) => booth.jobIds) }, ...publicJobFilter() }).select("title location locationType type salaryMin salaryMax salaryPeriod salaryCurrency").lean()).map((job) => [String(job._id), job]));
  const own = booths.find((booth) => workspace && String(booth.companyId) === String(workspace._id));
  const here = new Map(phase(event) !== "live" ? [] : await Promise.all(booths.filter(({ closed }) => !closed).map(async ({ _id }) => [String(_id), await peopleAt(String(_id))] as const)));
  return { ...event, phase: phase(event), registered: !!registered, canOpenBooth: !!workspace, myBooth: own || null,
    booths: booths.flatMap(({ companyId, jobIds, closed, ...booth }) => closed || !companies.has(String(companyId)) ? [] : [{ ...booth, company: companies.get(String(companyId)), here: here.get(String(booth._id)) || 0, mine: booth._id === own?._id, jobs: jobIds.flatMap((id) => jobs.get(String(id)) || []) }]) };
};
export const register = async (eventId: string, userId: string) => {
  const event = await publicEvent(eventId);
  if (phase(event) === "past") throw new AppError("This event has ended", 409);
  await EventRegistration.updateOne({ eventId: event._id, userId }, { $setOnInsert: { eventId: event._id, userId } }, { upsert: true }).catch((error) => { if (error?.code !== 11000) throw error; });
  return { registered: true };
};
export const unregister = async (eventId: string, userId: string) => {
  await EventRegistration.deleteOne({ eventId: assertId(eventId, "event ID"), userId });
  const booths = await EventBooth.distinct("_id", { eventId });
  if (booths.length) getIO()?.in(`user:${userId}`).socketsLeave(booths.map((id) => boothRoom(String(id))));
  return { registered: false };
};

export const saveBooth = async (eventId: string, actorId: string, input: BoothInput) => {
  const event = await publicEvent(eventId);
  if (phase(event) === "past") throw new AppError("This event has ended", 409);
  const { company } = await companyForActor(actorId, "applications");
  const jobIds = [...new Set(input.jobIds)];
  if (jobIds.length !== await Job.countDocuments({ $and: [{ _id: { $in: jobIds } }, jobOwnerFilter(company), publicJobFilter()] })) throw new AppError("Show only your own open jobs", 400);
  const key = { eventId: event._id, companyId: company._id };
  return withCompanyQuotaLock(String(company._id), async (session) => {
    // Editing, or opening again after closing, does not use up another booth.
    const existing = await EventBooth.findOneAndUpdate(key, { $set: { ...input, jobIds, closed: false } }, { session, returnDocument: "after", runValidators: true }).lean();
    if (existing) return existing;
    if (event.maxBooths && await EventBooth.countDocuments({ eventId: event._id, closed: false }).session(session) >= event.maxBooths) throw new AppError("All booths of this event are taken", 409);
    await requireMonthlyAllowance(String(company._id), "eventBooths", await EventBooth.countDocuments({ companyId: company._id, createdAt: { $gte: startOfMonth() } }).session(session));
    const [booth] = await EventBooth.create([{ ...key, ...input, jobIds, openedBy: actorId }], { session });
    return booth.toObject();
  });
};
export const closeBooth = async (eventId: string, actorId: string) => {
  const { company } = await companyForActor(actorId, "applications");
  const booth = await EventBooth.findOneAndUpdate({ eventId: assertId(eventId, "event ID"), companyId: company._id, closed: false }, { $set: { closed: true } }).lean();
  if (!booth) throw new AppError("Your company has no booth here", 404);
  getIO()?.in(boothRoom(String(booth._id))).socketsLeave(boothRoom(String(booth._id)));
  return { closed: true };
};

/** Who may read a booth's chat: people who joined the event, the booth's own team, and admins. */
export const boothAccess = async (boothId: string, viewer: Viewer) => {
  const booth = await EventBooth.findOne({ _id: assertId(boothId, "booth ID"), closed: false }).lean();
  if (!booth) throw new AppError("Booth not found", 404);
  const event = await publicEvent(String(booth.eventId));
  const company = (await openCompanies([booth.companyId])).get(String(booth.companyId));
  if (!company) throw new AppError("Booth not found", 404);
  const staff = viewer.role === "recruiter" && String((await workspaceOf(viewer))?._id) === String(booth.companyId);
  if (!staff && viewer.role !== "admin" && !(viewer.role === "seeker" && await EventRegistration.exists({ eventId: event._id, userId: viewer._id })))
    throw new AppError("Join the event to use this chat", 403);
  return { booth, event, company, staff };
};
const shown = (message: { _id: Types.ObjectId; boothId: Types.ObjectId; name: string; staff: boolean; text: string; createdAt: Date }) =>
  ({ _id: String(message._id), boothId: String(message.boothId), name: message.name, staff: message.staff, text: message.text, createdAt: message.createdAt });
export const boothMessages = async (boothId: string, viewer: Viewer, before?: string) => {
  const { booth, event, staff } = await boothAccess(boothId, viewer);
  const rows = await EventMessage.find({ boothId: booth._id, hiddenBy: { $exists: false }, ...(before ? { _id: { $lt: before } } : {}) }).sort({ _id: -1 }).limit(PAGE + 1).lean();
  return { phase: phase(event), canModerate: staff || viewer.role === "admin", canWrite: phase(event) === "live" && viewer.role !== "admin", hasMore: rows.length > PAGE,
    messages: rows.slice(0, PAGE).reverse().map((row) => ({ ...shown(row), mine: String(row.userId) === viewer._id })) };
};
/** Others see "Sara K.", never the full name: a booth is a room full of strangers. */
const shortName = (name = "") => { const [first, ...rest] = name.trim().split(/\s+/); return first ? `${first.slice(0, 40)}${rest.length ? ` ${[...rest[rest.length - 1]][0].toUpperCase()}.` : ""}` : "Guest"; };
export const postMessage = async (boothId: string, viewer: Viewer, text: string) => {
  const { booth, event, company, staff } = await boothAccess(boothId, viewer);
  if (viewer.role === "admin") throw new AppError("Admins can remove messages here, not write them", 403);
  if (phase(event) !== "live") throw new AppError(phase(event) === "past" ? "This event has ended" : "The chat opens when the event starts", 409);
  const user = await User.findById(viewer._id).select("name").lean();
  const message = await EventMessage.create({ eventId: event._id, boothId: booth._id, userId: viewer._id, name: staff ? `${shortName(user?.name).split(" ")[0]}, ${company.companyName || "Employer"}`.slice(0, 160) : shortName(user?.name), staff, text });
  getIO()?.to(boothRoom(boothId)).emit("booth:message", { message: shown(message) });
  return { ...shown(message), mine: true };
};
export const removeMessage = async (messageId: string, viewer: Viewer) => {
  const message = await EventMessage.findOne({ _id: assertId(messageId, "message ID"), hiddenBy: { $exists: false } }).lean();
  if (!message) throw new AppError("Message not found", 404);
  // Anyone may take back their own words; the booth's team and admins may remove any.
  if (String(message.userId) !== viewer._id) {
    const { staff } = await boothAccess(String(message.boothId), viewer);
    if (!staff && viewer.role !== "admin") throw new AppError("Only the booth's team can remove messages", 403);
  }
  await EventMessage.updateOne({ _id: message._id }, { $set: { hiddenBy: viewer._id } });
  if (viewer.role === "admin") await recordAudit({ actorId: viewer._id, action: "event.message-removed", targetKind: "event-message", targetId: messageId });
  getIO()?.to(boothRoom(String(message.boothId))).emit("booth:message-removed", { boothId: String(message.boothId), messageId });
  return { removed: true };
};

/* Administration */
export const manageEvents = async () => {
  const events = await HiringEvent.find().sort({ startsAt: -1 }).limit(200).lean(), ids = events.map((event) => event._id);
  const count = (model: typeof EventBooth | typeof EventRegistration, match: object) => (model as typeof EventBooth).aggregate<{ _id: Types.ObjectId; total: number }>([{ $match: { eventId: { $in: ids }, ...match } }, { $group: { _id: "$eventId", total: { $sum: 1 } } }]);
  const [booths, people] = (await Promise.all([count(EventBooth, { closed: false }), count(EventRegistration, {})])).map((rows) => new Map(rows.map((row) => [String(row._id), row.total])));
  return events.map((event) => ({ ...event, phase: phase(event), booths: booths.get(String(event._id)) || 0, registrations: people.get(String(event._id)) || 0 }));
};
/** Everyone who joined, and whoever opened each booth. Sent as their own notice: no admin's name or photo. */
const tellEveryone = async (event: IHiringEvent, title: string, body: string, key: string) => {
  const [people, booths] = await Promise.all([EventRegistration.distinct("userId", { eventId: event._id }), EventBooth.distinct("openedBy", { eventId: event._id, closed: false })]);
  for (const receiver of [...people, ...booths]) await createNotification({ title, link: `/events/${event._id}`, sender: receiver, receiver, dedupeKey: `event:${event._id}:${key}:${receiver}`, email: { body } }).catch((error) => console.error("Event notice failed", error));
};
const when = (event: IHiringEvent) => `${event.startsAt.toISOString().slice(0, 16).replace("T", ", ")} UTC`;
/** The number of booths can be left open. */
const kept = ({ maxBooths, ...input }: EventInput) => ({ $set: { ...input, ...(maxBooths ? { maxBooths } : {}) }, ...(maxBooths ? {} : { $unset: { maxBooths: "" } }) });
export const createEvent = async (actorId: string, { maxBooths, ...input }: EventInput) => HiringEvent.create({ ...input, ...(maxBooths ? { maxBooths } : {}), createdBy: actorId });
/** Companies that have an open job now hear about a new event once. Their owner is the sender, as with the other notices. */
const tellCompanies = async (event: IHiringEvent) => {
  const owners = await Company.distinct("userId", { $or: [{ userId: { $in: await Job.distinct("author", publicJobFilter()) } }, { _id: { $in: await Job.distinct("companyId", publicJobFilter()) } }] }) as Types.ObjectId[];
  for (const receiver of owners.slice(0, 5000)) await createNotification({ title: `New hiring event: ${event.title}`, link: `/events/${event._id}`, sender: receiver, receiver, dedupeKey: `event:${event._id}:new:${receiver}` }).catch((error) => console.error("Event notice failed", error));
};
export const updateEvent = async (actorId: string, eventId: string, input: EventInput) => {
  const before = await HiringEvent.findOneAndUpdate({ _id: assertId(eventId, "event ID"), status: { $ne: "cancelled" }, $or: [{ status: "draft" }, { startsAt: { $gt: new Date() } }] }, kept(input), { runValidators: true }).lean();
  if (!before) throw new AppError("An event that has started, ended or been cancelled cannot be changed", 409);
  const event = { ...before, ...input, maxBooths: input.maxBooths || undefined };
  if (before.status === "published") {
    await recordAudit({ actorId, action: "event.update", targetKind: "event", targetId: eventId, before: before.startsAt.toISOString(), after: input.startsAt.toISOString() });
    if (before.startsAt.getTime() !== input.startsAt.getTime()) void tellEveryone(event, `New time for ${event.title}`, `"${event.title}" now starts at ${when(event)}. Open the event to see it in your own time zone.`, `moved:${input.startsAt.getTime()}`).catch((error) => console.error("Event notice failed", error));
  }
  return event;
};
export const setEventStatus = async (actorId: string, eventId: string, status: "published" | "cancelled" | "ended") => {
  const now = new Date();
  if (status === "ended") {
    const live = await HiringEvent.findOneAndUpdate({ _id: assertId(eventId, "event ID"), status: "published", startsAt: { $lte: now }, endsAt: { $gt: now } }, { $set: { endsAt: now } }).lean();
    if (!live) throw new AppError("Only an event that is live can be ended", 409);
    await recordAudit({ actorId, action: "event.ended", targetKind: "event", targetId: eventId, before: "live", after: "ended" });
    return { _id: live._id, status };
  }
  const event = await HiringEvent.findOneAndUpdate({ _id: assertId(eventId, "event ID"), ...(status === "published" ? { status: "draft", startsAt: { $gt: now } } : { status: { $in: ["draft", "published"] }, endsAt: { $gt: now } }) }, { $set: { status } }).lean();
  if (!event) throw new AppError(status === "published" ? "Only a draft with a start in the future can be published" : "This event cannot be cancelled any more", 409);
  await recordAudit({ actorId, action: `event.${status}`, targetKind: "event", targetId: eventId, before: event.status, after: status });
  if (status === "published" && event.tellCompanies) void tellCompanies({ ...event, status }).catch((error) => console.error("Event notice failed", error));
  if (status === "cancelled" && event.status === "published") {
    const booths = await EventBooth.distinct("_id", { eventId: event._id });
    if (booths.length) getIO()?.in(booths.map((id) => boothRoom(String(id)))).socketsLeave(booths.map((id) => boothRoom(String(id))));
    void tellEveryone({ ...event, status }, `Cancelled: ${event.title}`, `"${event.title}", planned for ${when(event)}, will not take place.`, "cancelled").catch((error) => console.error("Event notice failed", error));
  }
  return { _id: event._id, status };
};
/** Scheduled: a day before and an hour before. Each person is claimed first, so several servers send it once. */
export const sendEventReminders = async (now = new Date()) => {
  const events = await HiringEvent.find({ status: "published", startsAt: { $gt: now, $lte: new Date(now.getTime() + 24 * HOUR) } }).lean();
  let sent = 0;
  for (const event of events) {
    const start = event.startsAt.getTime(), soon = start - now.getTime() <= HOUR, key = `${start}:${soon ? "hour" : "day"}`;
    // Someone who joined after the reminder was due just saw the date.
    const due = { eventId: event._id, reminded: { $ne: key }, createdAt: { $lte: new Date(start - (soon ? 1 : 24) * HOUR) } };
    const remind = async (receiver: Types.ObjectId) => {
      await createNotification({ title: `${soon ? "Starting soon" : "Starts within a day"}: ${event.title}`, link: `/events/${event._id}`, sender: receiver, receiver, dedupeKey: `event:${event._id}:${key}:${receiver}`,
        email: { body: `"${event.title}" starts at ${when(event)}. Open the event to see it in your own time zone.` } }).catch((error) => console.error("Event reminder failed", error));
      sent++;
    };
    for (const row of await EventRegistration.find(due).select("userId").limit(2000).lean()) if ((await EventRegistration.updateOne({ _id: row._id, reminded: { $ne: key } }, { $addToSet: { reminded: key } })).modifiedCount) await remind(row.userId);
    for (const row of await EventBooth.find({ ...due, closed: false }).select("openedBy").limit(500).lean()) if ((await EventBooth.updateOne({ _id: row._id, reminded: { $ne: key } }, { $addToSet: { reminded: key } }, { timestamps: false })).modifiedCount) await remind(row.openedBy);
  }
  return sent;
};
