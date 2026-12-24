import { z } from "zod";
import { AppError } from "../../lib/errors";
import { normalizeSkills } from "../../lib/skills";

const jobType = z.enum(["full-time", "part-time", "contract", "internship", "freelance"]);
const locationType = z.enum(["remote", "onsite", "hybrid"]);
const salaryPeriod = z.enum(["hourly", "daily", "weekly", "monthly", "yearly"]);
const experienceLevel = z.enum(["entry", "junior", "mid", "senior", "lead"]);
const status = z.enum(["draft", "scheduled", "published", "closed"]);
const currency = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code such as USD");
const text = (max = 300) => z.string().trim().min(1, "Cannot be empty").max(max);
const strings = (max = 80, size = 300) => z.array(text(size)).max(max);
const numeric = (minimum: number) => z.preprocess(
  value => value === "" || value === null ? undefined : value,
  z.coerce.number().finite().min(minimum));
const optionalNumber = (minimum: number) => z.preprocess(
  value => value === "" || value === null ? undefined : value,
  z.coerce.number().finite().min(minimum).optional());
const optionalDate = z.preprocess(value => value === "" || value === null ? undefined : value,
  z.coerce.date().optional());

const screeningQuestion = z.object({
  /** Kept when a job is edited, so an application form that is already open still matches. */
  _id: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  question: text(300),
  type: z.enum(["yes_no", "number", "choice", "text"]),
  required: z.boolean().default(true),
  options: z.array(text(120)).max(10).default([]),
  knockout: z.object({ accept: z.array(z.string().trim().max(120)).max(10).optional(),
    min: optionalNumber(0), max: optionalNumber(0) }).nullish(),
}).superRefine((row, context) => {
  const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });
  if (row.type === "choice" && new Set(row.options).size < 2) issue("options", "Add at least two different options");
  if (new Set(row.options).size !== row.options.length) issue("options", "Each option must be different");
  const allowed = row.type === "yes_no" ? ["yes", "no"] : row.type === "choice" ? row.options : [];
  if (row.type !== "number" && row.type !== "text" && row.knockout?.accept?.some((value) => !allowed.includes(value)))
    issue("knockout", "Accepted answers must be among the options");
  if (row.type === "number" && row.knockout?.min !== undefined && row.knockout.max !== undefined && row.knockout.min > row.knockout.max)
    issue("knockout", "The minimum cannot be above the maximum");
}).transform(({ knockout, ...row }) => {
  // Keep only what fits the question type; a rule that accepts everything is no rule.
  const accept = ["yes_no", "choice"].includes(row.type) ? [...new Set(knockout?.accept || [])] : [];
  const rule = accept.length && accept.length < (row.type === "yes_no" ? 2 : row.options.length) ? { accept } :
    row.type === "number" && (knockout?.min !== undefined || knockout?.max !== undefined) ? { min: knockout?.min, max: knockout?.max } : undefined;
  // Skipping a must-have question would dodge the rule, so it is always required.
  return { ...row, options: row.type === "choice" ? row.options : [], required: row.required || !!rule, ...(rule ? { knockout: rule } : {}) };
});
const screeningQuestions = z.array(screeningQuestion).max(10, "Ask at most 10 questions")
  .refine((rows) => { const ids = rows.flatMap((row) => row._id ?? []); return new Set(ids).size === ids.length; }, "Duplicate question");

/** All create and update calls use one plain object, not a Zod union with opaque errors. */
const fields = z.object({
  title: text(140),
  category: text(120).optional(),
  subcategory: text(120).optional(),
  type: jobType.optional(),
  location: text(180).optional(),
  locationType: locationType.optional(),
  salaryMin: optionalNumber(0),
  salaryMax: optionalNumber(0),
  salaryPeriod: salaryPeriod.optional(),
  salaryCurrency: currency.optional(),
  experienceLevel: experienceLevel.optional(),
  description: text(10000).optional(),
  bannerUrl: z.union([z.string().url().startsWith("https://").max(2048), z.literal("")]).optional(),
  requirements: strings().optional(),
  responsibilities: strings().optional(),
  benefits: strings().optional(),
  skills: strings(80, 100).transform(normalizeSkills).optional(),
  screeningQuestions: screeningQuestions.optional(),
  country: z.union([z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Choose a country"), z.literal("")]).optional(),
  applicationDeadline: optionalDate,
  positions: z.preprocess(value => value === "" || value === null ? undefined : value,
    z.coerce.number().int().min(1).optional()),
  publishAt: optionalDate.nullable().optional(),
  status: status.optional(),
  // Kept for older clients. The service always derives this from lifecycle status.
  isActive: z.boolean().optional(),
});

export const createJobValidation = fields.safeExtend({ title: text(140), status: status.default("published") });
export const updateJobValidation = fields.partial();
/** What a job template may hold: everything that describes the role, nothing about one particular opening. */
export const jobTemplateFields = fields.omit({ status: true, isActive: true, publishAt: true, applicationDeadline: true, bannerUrl: true }).partial();

const full = z.object({
  title: text(140), category: text(120), subcategory: text(120), type: jobType,
  location: text(180), locationType, salaryMin: numeric(0), salaryMax: numeric(0),
  salaryPeriod, experienceLevel, description: text(10000),
  requirements: strings().min(1, "Add at least one requirement"),
  responsibilities: strings().optional().default([]), benefits: strings().optional().default([]),
  skills: strings(80, 100).min(1, "Add at least one skill"),
  applicationDeadline: z.coerce.date(), positions: numeric(1).pipe(z.number().int()),
}).superRefine((job, context) => {
  if (job.salaryMin > job.salaryMax) context.addIssue({ code: "custom", path: ["salaryMax"], message: "Maximum salary must be at least the minimum" });
  if (job.salaryMin === 0 && job.salaryMax === 0) context.addIssue({ code: "custom", path: ["salaryMax"], message: "Enter a real salary range or explicitly use a supported unpaid role type; $0-$0 cannot be published" });
});

/** Check a fully merged record, not just fields sent by the edit form. */
export const assertPublishableJob = (job: Record<string, any>, now = new Date()) => {
  const parsed = full.safeParse(job);
  if (!parsed.success) {
    throw new AppError("Correct the highlighted job fields", 422, true,
      parsed.error.issues.map(issue => ({ field: issue.path.join(".") || "job", message: issue.message })));
  }
  const issues: Array<{ field: string; message: string }> = [];
  const deadline = parsed.data.applicationDeadline;
  if (deadline.getTime() <= now.getTime())
    issues.push({ field: "applicationDeadline", message: "Choose a deadline in the future" });
  if (job.status === "scheduled") {
    const publishAt = job.publishAt ? new Date(job.publishAt) : null;
    if (!publishAt || !Number.isFinite(publishAt.getTime()) || publishAt <= now)
      issues.push({ field: "publishAt", message: "Choose a future publication time" });
    else if (publishAt >= deadline)
      issues.push({ field: "publishAt", message: "Publication must happen before the application deadline" });
  }
  if (issues.length) throw new AppError("Correct the highlighted job fields", 422, true, issues);
};

export const validateCompleteJob = (candidate: Record<string, unknown>) => full.safeParse(candidate).success;

export const searchJobsValidation = z.object({
  search: z.string().max(120).optional(), q: z.string().max(120).optional(),
  category: z.string().max(120).optional(), subcategory: z.string().max(120).optional(),
  type: z.string().max(150).optional(), location: z.string().max(120).optional(),
  locationType: locationType.optional(), experienceLevel: z.string().max(150).optional(),
  minSalary: numeric(0).optional(), maxSalary: numeric(0).optional(),
  currency: currency.optional(),
  salaryRanges: z.string().max(300).optional(), companySizes: z.string().max(200).optional(), applicantCounts: z.string().max(150).optional(),
  postedDate: z.enum(["today", "3days", "week", "2weeks", "month", "anytime"]).optional(),
  sort: z.enum(["newest", "salary_high", "salary_low"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
}).refine(q => q.minSalary === undefined || q.maxSalary === undefined || q.minSalary <= q.maxSalary,
  { path: ["minSalary"], message: "Minimum salary cannot be greater than maximum" });

export type CreateJobInput = z.infer<typeof createJobValidation>;
export type UpdateJobInput = z.infer<typeof updateJobValidation>;
export type SearchJobsInput = z.infer<typeof searchJobsValidation>;
export default { createJobValidation, updateJobValidation, searchJobsValidation };
