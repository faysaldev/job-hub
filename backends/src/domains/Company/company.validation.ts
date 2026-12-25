import { z } from "zod";
import { FUNDING_STAGES } from "./company.model";

// Rendered as a public link, so schemes such as javascript: must never be stored.
const website = z.string().max(2048).url("Invalid URL format")
  .refine((value) => /^https?:\/\//i.test(value), "Website must start with http:// or https://")
  .optional().or(z.literal(""));

const percent = z.number().min(0).max(100);
/** null removes the startup profile. */
const startup = z.object({
  stage: z.enum(FUNDING_STAGES).optional(), totalRaised: z.number().int().min(0).max(1e12).optional(),
  foundedYear: z.number().int().min(1900).refine((year) => year <= new Date().getFullYear(), "The founding year cannot be in the future").optional(),
  teamSize: z.number().int().min(1).max(1_000_000).optional(), investors: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  equityMin: percent.optional(), equityMax: percent.optional(), equityNote: z.string().trim().max(300).optional(),
}).refine((value) => value.equityMin === undefined || value.equityMax === undefined || value.equityMin <= value.equityMax,
  { path: ["equityMin"], message: "Lowest equity cannot be above the highest" }).nullable().optional();

export const createCompanyValidation = z.object({
  companyName: z.string().trim().max(140).optional(),
  careersSlug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(60).optional(),
  careersHeadline: z.string().trim().max(140).optional(),
  careersDescription: z.string().trim().max(3000).optional(),
  careersEnabled: z.boolean().optional(),
  startup,
  industries: z.string().optional(),
  companySize: z.string().optional(),
  companyLocation: z.string().optional(),
  website,
  description: z.string().trim().max(5000, "Use 5000 characters or fewer").optional(),
  companyLogo: z.string().max(2048).refine((value) => {
    if (!value) return true;
    try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname; }
    catch { return false; }
  }, "Logo must have an HTTPS URL").optional(),
});

export const updateCompanyValidation = z.object({
  companyName: z.string().trim().max(140).optional(),
  careersSlug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(60).optional(),
  careersHeadline: z.string().trim().max(140).optional(),
  careersDescription: z.string().trim().max(3000).optional(),
  careersEnabled: z.boolean().optional(),
  startup,
  industries: z.string().optional(),
  companySize: z.string().optional(),
  companyLocation: z.string().optional(),
  website,
  description: z.string().trim().max(5000, "Use 5000 characters or fewer").optional(),
  companyLogo: z.string().max(2048).refine((value) => {
    if (!value) return true;
    try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname; }
    catch { return false; }
  }, "Logo must have an HTTPS URL").optional(),
});

export type CreateCompanyInput = z.infer<typeof createCompanyValidation>;
export type UpdateCompanyInput = z.infer<typeof updateCompanyValidation>;

const companyValidator = {
  createCompanyValidation,
  updateCompanyValidation,
};

export default companyValidator;
