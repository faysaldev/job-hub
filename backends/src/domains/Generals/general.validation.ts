import { z } from "zod";

export const contactFormValidation = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  email: z.string().email("Please provide a valid email address").max(254),
  department: z.string().trim().min(1, "Department is required").max(100),
  subject: z.string().trim().min(1, "Subject is required").max(180),
  message: z.string().trim().min(10, "Message must be at least 10 characters long").max(10000),
});

const optional = (max: number) => z.string().trim().max(max).optional();
const salaryInsights = z.object({
  q: optional(100), category: optional(80), subcategory: optional(80),
  experienceLevel: z.enum(["entry", "junior", "mid", "senior", "lead"]).optional(),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).optional(),
});

const generalValidation = {
  salaryInsights,
  contactFormValidation,
};

export default generalValidation;
