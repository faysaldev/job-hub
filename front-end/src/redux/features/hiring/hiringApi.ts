import { baseApi } from "@/src/redux/baseApi/baseApi";
import type { Match } from "@/src/lib/match";
import type { ScreeningAnswer, ScreeningQuestion } from "@/src/lib/screening";
export type TeamRole = "owner" | "admin" | "recruiter" | "interviewer";
export interface TeamMember {
  _id: string; email: string; role: TeamRole; status: "invited" | "active" | "removed";
  companyId?: { _id: string; companyName?: string; careersSlug?: string } | string;
  userId?: string; expiresAt?: string;
}
export interface CompanyWorkspace {
  _id: string; userId: string; companyName?: string; careersSlug?: string; careersHeadline?: string;
  careersDescription?: string; careersEnabled?: boolean;
  verification?: { status: "unverified" | "pending" | "verified" | "rejected" };
}
export interface TeamResponse { workspace: null | { company: CompanyWorkspace; teamRole: TeamRole; members: TeamMember[]; capacity: { teamSeats: number; limit: number } }; invitations: TeamMember[] }
export interface Envelope<T> { data: T; message: string; status: string }
export type ApplicationStage = "applied" | "under_review" | "shortlisted" | "interview" | "offer" | "hired" | "rejected";
export interface ATSApplication {
  _id: string; status: ApplicationStage; isWithdrawn?: boolean;
  applicant: { _id: string; name: string; image?: string; email?: string };
  job_id: { _id: string; title: string; author: string };
  screeningAnswers?: ScreeningAnswer[];
  /** At least one must-have answer was missed. */
  screeningFlagged?: boolean;
  /** Null when the candidate keeps their profile private or either side lists no skills. */
  match?: Match | null;
  tests?: Array<{ _id: string; title: string; status: "invited" | "active" | "submitted" | "expired"; score?: number; passed?: boolean }>;
  referredBy?: string;
  resume_url: string; cover_letter?: string; createdAt: string; viewedAt?: string;
  allowedTransitions?: Array<"under_review" | "shortlisted" | "interview" | "hired" | "rejected">;
  /** The previous offer lapsed, so a new one may be sent. */
  canSendOffer?: boolean;
  boostPriority?: number;
  stageHistory?: Array<{ from?: string; to: string; note?: string; at: string }>;
  internalNotes?: Array<{ text: string; authorId: string; createdAt: string }>;
  offer?: { salary: number; currency: string; message?: string; expiresAt: string; status: "sent" | "accepted" | "declined" | "expired" };
}
export interface TemplateJob {
  title?: string; category?: string; subcategory?: string; type?: string; location?: string; locationType?: string; country?: string;
  salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string; experienceLevel?: string; description?: string;
  requirements?: string[]; responsibilities?: string[]; benefits?: string[]; skills?: string[]; positions?: number; screeningQuestions?: ScreeningQuestion[];
}
export interface HiringTemplate { _id: string; kind: "message" | "job"; name: string; body?: string; job?: TemplateJob; builtIn: boolean }
export type TemplateInput = { id?: string; name: string } & ({ kind: "message"; body: string } | { kind: "job"; job: TemplateJob });
export type BulkStage = "under_review" | "shortlisted" | "interview" | "rejected";
export interface BulkResult { results: Array<{ id: string; ok: boolean; error?: string }>; succeeded: number; failed: number }
export interface ATSFilters { status?: string; jobId?: string; screening?: "passed" | "flagged"; page?: number; limit?: number }
export interface ATSPage { data: ATSApplication[]; pagination: { page: number; limit: number; total: number; totalPages: number } }
const hiringApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getATSApplications: builder.query<ATSPage, ATSFilters>({
    query: (params) => ({ url: "/applications/recruiter", params }), providesTags: ["applications"],
  }),
  bulkApplications: builder.mutation<Envelope<BulkResult>, { ids: string[]; status?: BulkStage; message?: string }>({
    query: (body) => ({ url: "/applications/bulk", method: "POST", body }), invalidatesTags: ["applications", "conversations", "analytics"],
  }),
  getTemplates: builder.query<HiringTemplate[], HiringTemplate["kind"] | void>({
    query: (kind) => ({ url: "/templates", params: kind ? { kind } : {} }),
    transformResponse: (result: Envelope<HiringTemplate[]>) => result.data, providesTags: ["templates"],
  }),
  saveTemplate: builder.mutation<Envelope<HiringTemplate>, TemplateInput>({
    query: ({ id, ...body }) => ({ url: id ? `/templates/${id}` : "/templates", method: id ? "PUT" : "POST", body }), invalidatesTags: ["templates"],
  }),
  deleteTemplate: builder.mutation<Envelope<unknown>, string>({
    query: (id) => ({ url: `/templates/${id}`, method: "DELETE" }), invalidatesTags: ["templates"],
  }),
  getTeam: builder.query<Envelope<TeamResponse>, void>({
    query: () => "/recruiter-company/team", providesTags: ["company"],
  }),
  inviteTeamMember: builder.mutation<Envelope<TeamMember>, { email: string; role: Exclude<TeamRole, "owner"> }>({
    query: (body) => ({ url: "/recruiter-company/team", method: "POST", body }), invalidatesTags: ["company"],
  }),
  manageTeamMember: builder.mutation<Envelope<unknown>, { id: string; action: "accept" | "remove" | "role"; role?: Exclude<TeamRole, "owner"> }>({
    query: ({ id, ...body }) => ({ url: `/recruiter-company/team/${id}`, method: "PATCH", body }),
    invalidatesTags: ["company", "jobs", "applications"],
  }),
  requestCompanyVerification: builder.mutation<Envelope<unknown>, void>({
    query: () => ({ url: "/recruiter-company/verification-request", method: "POST" }), invalidatesTags: ["company"],
  }),
}) });
export const { useGetATSApplicationsQuery, useBulkApplicationsMutation, useGetTemplatesQuery, useSaveTemplateMutation,
  useDeleteTemplateMutation, useGetTeamQuery, useInviteTeamMemberMutation, useManageTeamMemberMutation,
  useRequestCompanyVerificationMutation } = hiringApi;
