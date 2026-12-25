import { Response } from "express";
import type { AppRequest as Request } from "../../types/protected-request";
import { asyncHandler } from "../../lib/errorsHandle";
import { AppError } from "../../lib/errors";
import httpStatus from "http-status";
import { response } from "../../lib/response";
import { ProtectedRequest } from "../../types/protected-request";
import jobService from "./job.services";
import { jobMatches, parseIds, suggestedCandidates } from "../Matching/match.services";

// Get all jobs with optional filters and pagination
const getAllJobs = asyncHandler(async (req: Request, res: Response) => {
  const {
    q,
    category,
    subcategory,
    type,
    location,
    locationType,
    experienceLevel,
    minSalary,
    maxSalary,
    currency,
    salaryRanges,
    companySizes,
    applicantCounts,
    postedDate,
    sort,
    page,
    limit,
  } = req.query;

  const result = await jobService.searchJobs({
    searchTerm: (q || req.query.search) as string,
    category: category as string,
    subcategory: subcategory as string,
    type: type as string,
    experienceLevel: experienceLevel as string,
    location: location as string,
    locationType: locationType as string,
    minSalary: minSalary ? parseInt(minSalary as string) : undefined,
    maxSalary: maxSalary ? parseInt(maxSalary as string) : undefined,
    currency: currency ? String(currency).toUpperCase() : undefined,
    salaryRanges: salaryRanges as string,
    companySizes: companySizes as string,
    applicantCounts: applicantCounts as string,
    postedDate: postedDate as string,
    sort: sort as "newest" | "salary_high" | "salary_low" | undefined,
    page: Number(page) || 1,
    limit: Number(limit) || 10,
  });

  res.status(httpStatus.OK).json(
    response({
      message: "Jobs retrieved successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: result,
    }),
  );
});

// Get job by ID
const getJobById = asyncHandler(async (req: Request, res: Response) => {
  const { jobId } = req.params;
  const job = await jobService.getJobById(jobId, (req as ProtectedRequest).user?._id);

  if (!job) {
    throw new AppError("Job not found", httpStatus.NOT_FOUND);
  }
  // Hiring teams get the full record of their own jobs; only outside visitors count as views.
  const viewer = (req as ProtectedRequest).user;
  if (viewer?.role !== "admin" && job.viewCount === undefined)
    void jobService.recordView(jobId, viewer?._id || `${req.ip}:${req.get("user-agent") || ""}`).catch(() => undefined);

  res.status(httpStatus.OK).json(
    response({
      message: "Job retrieved successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: job,
    }),
  );
});

// Get jobs by author ID
const getJobsByAuthorId = asyncHandler(async (req: Request, res: Response) => {
  const { authorId } = req.params;
  const jobs = await jobService.getJobsByAuthorId(authorId, (req as ProtectedRequest).user?._id);

  res.status(httpStatus.OK).json(
    response({
      message: "Jobs retrieved successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: jobs,
    }),
  );
});

// Create a new job (requires authentication)
const createJob = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const job = await jobService.createJob(req.body, req.user!._id);

  res.status(httpStatus.CREATED).json(
    response({
      message: "Job created successfully",
      status: "OK",
      statusCode: httpStatus.CREATED,
      data: job,
    }),
  );
});

// Update a job (requires authentication)
const updateJob = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const { jobId } = req.params;
  const updateData = req.body;
  const updated = await jobService.updateJob(jobId, updateData, req.user!._id);
  if (!updated) throw new AppError("Job not found or permission denied", 404);

  res.status(httpStatus.OK).json(
    response({
      message: "Job updated successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: updated,
    }),
  );
});

// Delete a job (requires authentication)
const deleteJob = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const { jobId } = req.params;

  const deleted = await jobService.deleteJob(jobId, req.user!._id);
  if (!deleted) throw new AppError("Job not found or permission denied", 404);

  res.status(httpStatus.OK).json(
    response({
      message: "Job archived successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: {},
    }),
  );
});

const getWorkspaceJobs = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const result = await jobService.getWorkspaceJobs(req.user!._id, req.query);
  res.status(200).json(response({ message: "Workspace jobs retrieved", status: "OK", statusCode: 200, data: result }));
});
const copyJob = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.status(201).json(response({ message: "Copied as a draft", status: "OK", statusCode: 201, data: await jobService.copyJob(req.params.jobId, req.user!._id) }));
});
const getSitemapJobs = asyncHandler(async (_req: Request, res: Response) => {
  res.json(response({ message: "Open jobs retrieved", status: "OK", statusCode: 200, data: await jobService.getSitemapJobs() }));
});
const getMatches = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.json(response({ message: "Match scores retrieved", status: "OK", statusCode: 200,
    data: await jobMatches(req.user!._id, parseIds(req.query.ids)) }));
});
const getSuggestedCandidates = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  res.json(response({ message: "Suggested candidates retrieved", status: "OK", statusCode: 200,
    data: await suggestedCandidates(req.params.jobId, req.user!._id, req.query) }));
});
const jobController = {
  getMatches,
  getSuggestedCandidates,
  getSitemapJobs,
  getWorkspaceJobs, copyJob,
  getAllJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  searchJobs: getAllJobs,
  getJobsByAuthorId,
};

export default jobController;
