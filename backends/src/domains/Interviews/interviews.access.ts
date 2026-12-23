import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import CompanyMember from "../Company/company.member.model";

/** An interviewer is the company's owner or an active teammate. */
export const assertInterviewer = async (company: { _id: Types.ObjectId; userId: Types.ObjectId }, assignee: string) => {
  if (assignee === String(company.userId)) return;
  const member = await CompanyMember.exists({ companyId: company._id, userId: assertId(assignee, "interviewer ID"),
    status: "active", role: { $in: ["admin", "recruiter", "interviewer"] } });
  if (!member) throw new AppError("Selected interviewer is not an active company member", 403);
};
