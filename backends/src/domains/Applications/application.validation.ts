import { z } from "zod";
import { Types } from "mongoose";
import { OFFER_CONTRACTS } from "./application.model";
import { messageText } from "../Templates/template.validation";
const id = z.string().refine((value) => Types.ObjectId.isValid(value), "Invalid ID");
export const createApplicationValidation = z.object({
  job_id: id,
  resume_url: z.string().max(2048).refine((value) => /^https:\/\/[^\s]+$/i.test(value) || /^asset:[a-f0-9]{24}$/i.test(value), "Invalid resume reference"),
  cover_letter: z.string().trim().min(30).max(5000).optional(),
  // Checked against the job's own questions by the service.
  screening_answers: z.array(z.object({ question_id: id, answer: z.union([z.string().trim().max(1500), z.number().finite()]) })).max(20).optional(),
  referral_code: z.string().trim().max(40).optional(), // An unknown code is ignored: it must never stop someone from applying.
  boost: z.boolean().optional(), // server determines the fixed price
  // paid_amount deliberately omitted: applicants cannot choose their own charge.
});
export const applicationStatusValidation = z.object({
  status: z.enum(["applied", "under_review", "shortlisted", "interview", "offer", "rejected", "hired"]),
  rejection_note: z.string().trim().max(2000).optional(),
});

/** Hiring is left out on purpose: it is a decision about one person. */
export const bulkActionValidation = z.object({
  ids: z.array(id).min(1, "Choose at least one application").max(50, "Choose at most 50 applications at a time")
    .transform((values) => [...new Set(values)]),
  status: z.enum(["under_review", "shortlisted", "interview", "rejected"]).optional(),
  message: messageText.optional(),
}).refine((body) => body.status || body.message, { path: ["status"], message: "Choose a stage or write a message" });

export const atsActionValidation = z.discriminatedUnion("action", [
  z.object({ action: z.literal("stage"), status: z.enum(["under_review", "shortlisted", "interview", "hired", "rejected"]), note: z.string().trim().max(2000).optional(),
    /** Read by the candidate. Only sent with a rejection. */ message: messageText.optional() }),
  z.object({ action: z.literal("viewed") }),
  z.object({ action: z.literal("note"), text: z.string().trim().min(1).max(3000) }),
  z.object({ action: z.literal("offer"), salary: z.number().finite().nonnegative(), currency: z.string().regex(/^[A-Z]{3}$/),
    message: z.string().trim().max(4000).optional(), expiresAt: z.coerce.date(),
    period: z.enum(["hourly", "daily", "weekly", "monthly", "yearly"]).optional(), startDate: z.coerce.date().optional(),
    contract: z.enum(OFFER_CONTRACTS).optional(), trialMonths: z.number().int().min(0).max(12).optional(), terms: z.string().trim().max(2000).optional(),
    letterId: id.optional(),
    /** The offer sent earlier has no answer yet, and this one takes its place. */ change: z.boolean().optional() }),
  z.object({ action: z.literal("offer-response"), decision: z.enum(["accepted", "declined"]) }),
]);
