import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import Application from "../Applications/application.model";
import { companyForActor } from "../Company/company.access";
import { jobOwnerFilter } from "../Jobs/job.lifecycle";
import Job from "../Jobs/job.model";
import type { ISeeker } from "./seeker.model";

export type Viewer = { _id: string; role: string };
type ViewerCompany = Awaited<ReturnType<typeof companyForActor>>["company"] | null;

/** The company a recruiter works for, or null for anybody else. */
export const companyOfViewer = async (viewer?: Viewer): Promise<ViewerCompany> => viewer?.role !== "recruiter" ? null :
  companyForActor(viewer._id, "view").then(({ company }) => company, (error) => {
    if (error instanceof AppError && error.statusCode < 500) return null;
    throw error;
  });

/** For lists of people. A visitor who is not signed in could be from any company, and so could a recruiter without one:
 * they never get people who hide from some company, or hiding would end at the sign-out button. */
export const notHiddenFrom = (viewer: Viewer | undefined, company: ViewerCompany): Record<string, unknown> =>
  company ? { "privacy.hiddenFrom": { $ne: company._id } } : !viewer || viewer.role === "recruiter" ? { "privacy.hiddenFrom.0": { $exists: false } } : {};

/** For one person's page. Applying to a company shows it the profile again, for as long as the application is open. */
export const isHiddenFrom = async (seeker: { userId: Types.ObjectId; privacy?: ISeeker["privacy"] }, viewer: Viewer | undefined, company: ViewerCompany) => {
  const hidden = seeker.privacy?.hiddenFrom || [];
  if (!hidden.length) return false;
  if (!company) return !viewer || viewer.role === "recruiter";
  if (!hidden.some((id) => String(id) === String(company._id))) return false;
  return !(await Application.exists({ applicant: seeker.userId, isWithdrawn: { $ne: true }, job_id: { $in: await Job.distinct("_id", jobOwnerFilter(company)) } }));
};
