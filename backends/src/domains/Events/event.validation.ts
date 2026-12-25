import { z } from "zod";
const id = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid ID");
const HOUR = 3_600_000;
export const eventInput = z.object({ title: z.string().trim().min(5).max(140), description: z.string().trim().min(20).max(5000), startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  endsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  maxBooths: z.number().int().min(1).max(200).nullish(), timeZone: z.string().max(60).refine((zone) => { try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; } }, "Choose a time zone from the list").optional(), tellCompanies: z.boolean().default(false) }).superRefine((value, context) => {
  const length = value.endsAt.getTime() - value.startsAt.getTime();
  if (length < HOUR / 2 || length > 72 * HOUR) context.addIssue({ code: "custom", path: ["endsAt"], message: "An event lasts between 30 minutes and 3 days" });
  if (value.startsAt.getTime() <= Date.now()) context.addIssue({ code: "custom", path: ["startsAt"], message: "Choose a start in the future" });
});
export const eventStatus = z.object({ status: z.enum(["published", "cancelled", "ended"]) });
export const boothInput = z.object({ headline: z.string().trim().min(5).max(140), description: z.string().trim().max(2000).default(""), jobIds: z.array(id).max(20).default([]) });
export const messageInput = z.object({ text: z.string().trim().min(1).max(1000) });
export const messageQuery = z.object({ before: id.optional() });
export type EventInput = z.infer<typeof eventInput>;
export type BoothInput = z.infer<typeof boothInput>;
