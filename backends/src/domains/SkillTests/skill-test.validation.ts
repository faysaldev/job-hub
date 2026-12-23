import { z } from "zod";
import { Types } from "mongoose";
const id = z.string().refine((value) => Types.ObjectId.isValid(value), "Invalid ID");
const question = z.object({
  text: z.string().trim().min(5, "Write the question").max(1000),
  options: z.array(z.string().trim().min(1, "Fill in every answer").max(300)).min(2, "Give at least two answers").max(6),
  correct: z.number().int().min(0),
}).refine((row) => row.correct < row.options.length, { path: ["correct"], message: "Mark the right answer" })
  .refine((row) => new Set(row.options.map((option) => option.toLowerCase())).size === row.options.length, { path: ["options"], message: "Two answers are the same" });
export const testInput = z.object({
  title: z.string().trim().min(3).max(120), skill: z.string().trim().min(1).max(60), description: z.string().trim().max(1000).optional(),
  questions: z.array(question).min(3, "Add at least three questions").max(60),
  questionsPerAttempt: z.number().int().min(3).max(60).optional(),
  timeLimitMinutes: z.number().int().min(5).max(120), passPercent: z.number().int().min(10).max(100),
}).refine((test) => !test.questionsPerAttempt || test.questionsPerAttempt <= test.questions.length,
  { path: ["questionsPerAttempt"], message: "There are fewer questions than that" });
export type TestInput = z.infer<typeof testInput>;
export const statusInput = z.object({ status: z.enum(["draft", "published", "archived"]) });
export const sendInput = z.object({ applicationIds: z.array(id).min(1).max(50).transform((ids) => [...new Set(ids)]) });
export const answersInput = z.object({ answers: z.array(z.number().int().min(0).max(5).nullable()).max(60) });
