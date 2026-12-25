import { Response } from "express";
import { ProtectedRequest } from "../../types/protected-request";
import { asyncHandler } from "../../lib/errorsHandle";
import { response } from "../../lib/response";
import { adminActions, detailParams, exportQuery, recordQuery, reportInput } from "./operations.validation";
import { adminDetails, adminExport, adminOverview, adminRecords } from "./operations.records";
import * as service from "./operations.services";

const ok = (res: Response, data: unknown, message = "OK", statusCode = 200) =>
  res.status(statusCode).json(response({ message, status: "OK", statusCode, data: data as object }));
const requestId = (req: ProtectedRequest) => req.res?.locals?.requestId as string | undefined;

const overview = asyncHandler(async (_req: ProtectedRequest, res: Response) => ok(res, await adminOverview()));
const records = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  ok(res, await adminRecords(recordQuery.parse(req.query))));
const details = asyncHandler(async (req: ProtectedRequest, res: Response) => { const { kind, id } = detailParams.parse(req.params); ok(res, await adminDetails(kind, id)); });
const table = asyncHandler(async (req: ProtectedRequest, res: Response) => {
  const { kind, status, search } = exportQuery.parse(req.query);
  res.type("text/csv").set({ "Content-Disposition": `attachment; filename="jobhub-${kind}.csv"`, "Cache-Control": "no-store" }).send(await adminExport(kind, status, search));
});
const action = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  ok(res, await service.adminAction(req.user!._id, adminActions.parse(req.body), requestId(req)), "Action completed"));
const report = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  ok(res, await service.submitReport(req.user!._id, reportInput.parse(req.body)), "Report received", 201));
const recruiter = asyncHandler(async (req: ProtectedRequest, res: Response) =>
  ok(res, await service.recruiterAnalytics(req.user!._id, req.query.days)));
export default { overview, records, details, table, action, report, recruiter };
