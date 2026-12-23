import { z } from "zod";

// Rendered as a public link, so schemes such as javascript: must never be stored.
const website = z.string().max(2048).url("Invalid URL format")
  .refine((value) => /^https?:\/\//i.test(value), "Website must start with http:// or https://")
  .optional().or(z.literal(""));

export const createCompanyValidation = z.object({
  companyName: z.string().trim().max(140).optional(),
  careersSlug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(60).optional(),
  careersHeadline: z.string().trim().max(140).optional(),
  careersDescription: z.string().trim().max(3000).optional(),
  careersEnabled: z.boolean().optional(),
  industries: z.string().optional(),
  companySize: z.string().optional(),
  companyLocation: z.string().optional(),
  website,
  description: z.string().optional(),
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
  industries: z.string().optional(),
  companySize: z.string().optional(),
  companyLocation: z.string().optional(),
  website,
  description: z.string().optional(),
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
