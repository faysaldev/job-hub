import { z } from "zod";

const score = z.number().int().min(1, "Choose 1 to 5").max(5, "Choose 1 to 5");
const text = (minimum: number, maximum: number, what: string) =>
  z.string().trim().min(minimum, `${what}: write at least ${minimum} characters`).max(maximum);
const companyId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid company");
const role = z.string().trim().min(2, "Enter a job title").max(100);

const review = z.object({
  kind: z.literal("review"), role, rating: score, title: text(5, 120, "Headline"),
  scores: z.object({ culture: score, pay: score, balance: score, management: score, growth: score }).partial().optional(),
  pros: text(20, 2000, "Pros"), cons: text(20, 2000, "Cons"),
  recommend: z.boolean(), employment: z.enum(["current", "former"]),
});
const interview = z.object({
  kind: z.literal("interview"), role, experience: z.enum(["positive", "neutral", "negative"]), difficulty: score,
  outcome: z.enum(["offer", "no_offer", "withdrew", "waiting"]), process: text(30, 3000, "The process"),
  questions: z.array(z.string().trim().min(5, "A question needs at least 5 characters").max(300)).max(10).default([]),
});
export const createReview = z.discriminatedUnion("kind", [review.extend({ companyId }), interview.extend({ companyId })]);
export const updateReview = z.discriminatedUnion("kind", [review, interview]);
export const replyInput = z.object({ text: text(10, 2000, "Reply") });
export const listReviews = z.object({
  kind: z.enum(["review", "interview"]).default("review"), sort: z.enum(["newest", "highest", "lowest"]).default("newest"),
  page: z.coerce.number().int().min(1).max(10000).default(1), limit: z.coerce.number().int().min(1).max(20).default(10),
});
export type ReviewInput = z.infer<typeof updateReview>;
export type ListReviews = z.infer<typeof listReviews>;
