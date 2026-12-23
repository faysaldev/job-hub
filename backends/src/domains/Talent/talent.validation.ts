import { z } from "zod";
import { PAY_PERIODS } from "./talent.model";
const id = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid ID");
export const talentQuery = z.object({ jobId: id.optional(), skill: z.string().trim().max(100).optional(), location: z.string().trim().max(100).optional(),
  experienceLevel: z.enum(["entry-level", "mid-level", "senior-level", "expert"]).optional(), page: z.coerce.number().int().min(1).max(1000).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export const offerInput = z.object({ talentId: z.string().regex(/^[A-Za-z0-9_-]{16}$/, "Choose a candidate"), jobId: id.optional(), title: z.string().trim().min(3).max(120),
  salaryMin: z.number().finite().positive().max(1e12), salaryMax: z.number().finite().positive().max(1e12), currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
  period: z.enum(PAY_PERIODS), message: z.string().trim().min(20, "Write at least 20 characters").max(2000) })
  .refine((value) => value.salaryMin <= value.salaryMax, { path: ["salaryMax"], message: "The highest pay cannot be below the lowest" });
export const answerInput = z.object({ answer: z.enum(["accept", "decline"]) });
export type OfferInput = z.infer<typeof offerInput>;
export type TalentQuery = z.infer<typeof talentQuery>;
