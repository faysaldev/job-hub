import { z } from "zod";
import { socialLink, webLink } from "../../lib/links";
import { normalizeSkills } from "../../lib/skills";

/** The form sends "" for a list left on "Select": that means not chosen, and clears an earlier choice. */
const choice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal("").transform(() => null), z.null()]).optional();

// The profile form has the same limits (profileRules.ts).
const designation = z.string().trim().max(120, "Use 120 characters or fewer for your headline").optional();
const aboutMe = z.string().trim().max(3000, "Use 3000 characters or fewer about yourself").optional();

const privacy = z.object({ profileVisibility: z.enum(["private", "public"]), searchable: z.boolean(),
  allowContact: z.boolean(), openToOffers: z.boolean(),
  hiddenFrom: z.array(z.string().regex(/^[a-f0-9]{24}$/i, "Choose a company from the list")).max(50, "You can hide from up to 50 companies")
    .transform((ids) => [...new Set(ids.map((id) => id.toLowerCase()))]) }).partial().optional();

const workExperienceSchema = z.object({
  position: z.string().optional(),
  durationFrom: z.string().optional(),
  durationTo: z.string().optional(),
  companyName: z.string().optional(),
  responsibilities: z.array(z.string()).optional(),
});

const educationSchema = z.object({
  school: z.string().optional(),
  degree: z.string().optional(),
  year: z.string().optional(),
});

const resumeSchema = z.object({
  resumeName: z.string().optional(),
  resumeLink: z.string().max(2048).refine((value) => {
    if (!value) return true;
    if (/^asset:[a-f0-9]{24}$/i.test(value)) return true;
    try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname; }
    catch { return false; }
  }, "Resume must be a secure HTTPS link or a private uploaded file").optional(),
});

const projectSchema = z.object({
  project_name: z.string().min(1, "Project name is required"),
  description: z.string().min(1, "Description is required"),
  live_url: webLink.optional(),
});

const socialProfilesSchema = z.object({
  linkedin: socialLink("https://www.linkedin.com/in/").optional(),
  github: socialLink("https://github.com/").optional(),
  twitter: socialLink("https://x.com/").optional(),
});

export const createSeekerValidation = z.object({
  userLocation: z.string().optional(),
  privacy,
  preferences: z.object({ jobTypes: z.array(z.enum(["full-time", "part-time", "contract", "internship", "freelance"])).max(5).optional(),
    locations: z.array(z.string().max(120)).max(12).optional(), expectedSalaryMin: z.number().finite().min(0).optional(),
    expectedSalaryMax: z.number().finite().min(0).optional(),
    expectedSalaryCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code").optional(), willingToRelocate: z.boolean().optional() }).optional(),

  designation,
  aboutMe,
  skills: z.array(z.string().max(100)).max(150).transform(normalizeSkills).optional(),
  totalExperience: z.string().optional(),
  experienceLevel: choice(["entry-level", "mid-level", "senior-level", "expert"]),
  availability: choice(["immediately", "1-week", "2-weeks", "1-month"]),
  jobType: choice(["hybrid", "onsite", "remote"]),
  recentProjects: z.array(projectSchema).optional(),
  workExperiences: z.array(workExperienceSchema).optional(),
  educations: z.array(educationSchema).optional(),
  resume: resumeSchema.optional(),
  portfolio: webLink.optional(),
  socialProfiles: socialProfilesSchema.optional(),
  // Profile strength is calculated by the server, not controlled by a client.
});

export const updateSeekerValidation = z.object({
  userLocation: z.string().optional(),
  privacy,
  preferences: z.object({ jobTypes: z.array(z.enum(["full-time", "part-time", "contract", "internship", "freelance"])).max(5).optional(),
    locations: z.array(z.string().max(120)).max(12).optional(), expectedSalaryMin: z.number().finite().min(0).optional(),
    expectedSalaryMax: z.number().finite().min(0).optional(),
    expectedSalaryCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code").optional(), willingToRelocate: z.boolean().optional() }).optional(),

  designation,
  aboutMe,
  skills: z.array(z.string().max(100)).max(150).transform(normalizeSkills).optional(),
  totalExperience: z.string().optional(),
  experienceLevel: choice(["entry-level", "mid-level", "senior-level", "expert"]),
  availability: choice(["immediately", "1-week", "2-weeks", "1-month"]),
  jobType: choice(["hybrid", "onsite", "remote"]),
  recentProjects: z.array(projectSchema).optional(),
  workExperiences: z.array(workExperienceSchema).optional(),
  educations: z.array(educationSchema).optional(),
  resume: resumeSchema.optional(),
  portfolio: webLink.optional(),
  socialProfiles: socialProfilesSchema.optional(),
  // Profile strength is calculated by the server, not controlled by a client.
});

export const parseResumeValidation = z.object({
  /** An uploaded file, e.g. one not saved to the profile yet. Defaults to the resume on the profile. */
  resume: z.string().regex(/^asset:[a-f0-9]{24}$/i, "Upload a PDF or DOCX file first").optional(),
});

const seekerValidation = {
  createSeekerValidation,
  updateSeekerValidation,
};

export default seekerValidation;
