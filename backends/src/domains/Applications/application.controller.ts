import { Response } from "express";
import service from "./application.services";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { ProtectedRequest } from "../../types/protected-request";
import { addActivityLogService } from "../Seeker/seeker.services";
import { createBoostSession } from "../Stripe/stripe.controller";
import { AppError } from "../../lib/errors";
import { notifyReferrer } from "../Referrals/referral.services";
import { bulkAction } from "./application.bulk";

const success = (res: Response, message: string, data: any, code = 200) => res.status(code).json(
  response({ message, status: "OK", statusCode: code, data }));
const createApplication = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const { application, job } = await service.createApplication({ ...req.body, applicant: req.user!._id });
  // Side effects must not turn an already-saved application into a client-visible failure.
  await Promise.allSettled([
    service.notifyNewApplication(job, req.user!._id, application._id),
    notifyReferrer(application._id, "applied"),
    addActivityLogService(req.user!._id, `Applied for ${job.title}`),
  ]);
  let checkoutData = null;
  let paymentUnavailable = false;
  let paymentMessage: string | undefined;
  if (req.body.boost) {
    try { checkoutData = await createBoostSession(application._id.toString(), req.user!._id); }
    catch (error) { paymentUnavailable = true; paymentMessage = error instanceof AppError && error.statusCode < 500 ? error.message : "Optional checkout could not start. Your Standard application was saved; retry from My Applications."; }
  }
  success(res, "Application submitted", { application, checkoutData, paymentUnavailable, paymentMessage }, 201);
});
const getUserApplications = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  success(res, "Applications retrieved", await service.getApplicationsByApplicant(req.user!._id)));
const getOwnApplication = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  success(res, "Application retrieved", await service.getOwnApplication(req.params.applicationId, req.user!._id)));
const getRecruiterApplications = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const { applications, pagination } = await service.getRecruiterApplications(req.user!._id, req.query, req.user!.role === "admin");
  // `data` stays a plain list for existing clients; paging details sit beside it.
  res.status(200).json({ ...response({ message: "Recruiter applications retrieved", status: "OK", statusCode: 200,
    data: applications }), pagination });
});
const getApplicantPage = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  success(res, "Application retrieved", await service.getApplicantPage(req.params.applicationId, req.user!._id, req.user!.role === "admin")));
const updateApplicationStatus = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const updated = await service.updateApplicationStatus(req.params.applicationId, req.user!._id,
    req.body.status, req.body.rejection_note, req.user!.role === "admin");
  success(res, "Application status updated", updated);
});
const deleteApplication = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const deleted = await service.deleteApplication(req.params.applicationId, req.user!._id);
  success(res, "Application withdrawn", deleted);
});
const updateATS = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const updated = await service.atsAction(req.params.applicationId, req.user!._id, req.user!.role, req.body);
  success(res, "Application updated", updated);
});
const bulk = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const outcome = await bulkAction(req.user!._id, req.body);
  success(res, `${outcome.succeeded} of ${outcome.results.length} applications updated`, outcome);
});
export default { getApplicantPage, getOwnApplication, bulk, createApplication, getUserApplications, getRecruiterApplications, updateApplicationStatus, updateATS, deleteApplication };
