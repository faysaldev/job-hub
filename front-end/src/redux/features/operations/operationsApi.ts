import type { Appearance } from "@/src/lib/appearance";
import { baseApi } from "@/src/redux/baseApi/baseApi";

export type RecordKind = "companies"|"jobs"|"users"|"reports"|"reviews"|"support"|"subscriptions"|"invoices"|"stripe-events"|"audit";
export interface OpsOverview {
  generatedAt: string;
  totals: { users: number; companies: number; verified: number; openJobs: number; sponsored: number; applications: number };
  attention: { pendingVerification: number; asking: string[]; pendingReports: number; newestReport?: { targetKind: string; createdAt: string }; pendingReviews: number; oldestReview?: string; openSupport: number; answering: number; failedStripeEvents: number; pastDue: number };
  last30Days: { newUsers: number; newApplications: number; paidUsdCents: number; paidInvoices: number };
  applicationsPerDay: { day: string; count: number }[];
  decisions: OpsRecord[]; liveEvent: { _id: string; title: string } | null;
}
type CompanyRef = { _id: string; companyName?: string; companyLogo?: string; industries?: string };
export interface OpsRecord {
  _id: string; createdAt?: string; status?: string; reason?: string;
  /* Accounts */ name?: string; email?: string; image?: string; role?: string; suspendedAt?: string; suspensionReason?: string; /** Something of this account was reported and nobody has decided yet. */ reported?: boolean;
  /* Companies */ companyName?: string; companyLogo?: string; industries?: string; website?: string; companyLocation?: string; verification?: { status?: string; reason?: string; requestedAt?: string };
  /* Jobs */ title?: string; state?: string; location?: string; locationType?: string; company?: { companyName?: string }; author?: { name?: string }; moderation?: { status?: string; reason?: string; closed?: boolean }; publishedAt?: string;
  /* Everything that belongs to a company */ companyId?: CompanyRef | null;
  /* Reviews, with what JobHub knows about the author and what a first look at the words found */ kind?: "review" | "interview"; employment?: "current" | "former"; evidence?: "hired" | "interviewed" | "applied" | "none"; check?: { names: boolean; rude: boolean };
  rating?: number; pros?: string; cons?: string; process?: string; questions?: string[]; reply?: { text: string };
  /* Reports, one for each thing that was reported */ targetKind?: string; targetId?: string; category?: string; categories?: string[]; description?: string; texts?: string[]; count?: number; reviewer?: string; reviewedAt?: string; resolutionNote?: string;
  target?: { name?: string; status?: string; note?: string; date?: string; text?: string; logo?: string; ownerId?: string; blocked?: boolean }; chatMessage?: { text: string; name: string; eventId: string; removed: boolean };
  /* Support */ fullName?: string; subject?: string; department?: string; message?: string; account?: { _id: string; name?: string; image?: string; role: string; createdAt?: string };
  /* Money */ stripeInvoiceId?: string; amountPaidCents?: number; currency?: string; paidAt?: string; reversedAt?: string; planKey?: string; planVersion?: number;
  stripeStatus?: string; snapshot?: { name?: string; priceCents?: number; currency?: string }; paidThrough?: string; cancelAtPeriodEnd?: boolean; scheduledPlan?: { name?: string };
  type?: string; attempts?: number; lastError?: string; updatedAt?: string; processedAt?: string;
  /* Audit trail */ action?: string; before?: string; after?: string; actor?: string; about?: string;
}
export interface OpsRecords { kind: RecordKind; records: OpsRecord[]; counts: Record<string, number>;
  extra?: { beingChecked?: OpsRecord[]; lately?: OpsRecord[]; paidCents?: number; paid?: number; returnedCents?: number; returned?: number; failed?: OpsRecord[] };
  pagination: { page: number; limit: number; total: number; totalPages: number }; }
export interface JobFacts { _id: string; title: string; description: string; state: string; postedAt: string; location?: string; author?: { _id: string; name?: string; image?: string }; company?: { _id: string; name?: string; logo?: string; verified: boolean }; reports: number; categories: string[]; moderation?: { status?: string; reason?: string } }
export interface CompanyFacts { _id: string; name: string; logo?: string; industries?: string; website?: string; location?: string; verification?: OpsRecord["verification"]; createdAt?: string; owner?: { _id: string; name?: string; email: string }; emailFits: boolean; openJobs: number; reports: number; plan: string }
export interface AccountFacts { _id: string; name?: string; email: string; image?: string; role: string; isEmailVerified?: boolean; suspendedAt?: string; suspensionReason?: string; createdAt: string; company: { _id: string; name?: string; verification: string } | null; plan?: string;
  jobs: Array<{ _id: string; title: string; state: string; createdAt: string }>; jobCount: number; openJobs: number; applicants: number; applications: number; reports: { count: number; newest?: string; targetKind?: string; about?: string }; decisions: OpsRecord[]; lastJobAt?: string }
type FactsOf = { users: AccountFacts; companies: CompanyFacts; jobs: JobFacts };
export type OpsAction =
  | { action: "verify-company"; companyId: string; decision: "verified"|"rejected"; reason: string }
  | { action: "moderate-job"; jobId: string; decision: "blocked"|"restored"|"left"; reason: string }
  | { action: "user-access"; userId: string; decision: "suspend"|"restore"; reason: string }
  | { action: "review-report"; reportId: string; decision: "reviewing"|"resolved"|"dismissed"; reason: string }
  | { action: "moderate-review"; reviewId: string; decision: "published"|"rejected"|"closed"|"remove-reply"; reason: string }
  | { action: "support"; contactId: string; decision: "open"|"in_progress"|"resolved"; reason: string }
  | { action: "reconcile-invoice"; invoiceId: string }
  | { action: "retry-stripe-event"; eventId: string };
export interface RecruiterAnalytics {
  generatedAt: string; windowDays: number;
  totals: { totalJobs: number; openJobs: number; applications: number; completedInterviews: number;
    activePromotions: number; paidPromotions: number; paidPromotionCents: number; creditBalance: number };
  /** How far the people got who applied in this time. */
  progress: { applied: number; read: number; interview: number; offer: number; hired: number };
  jobs: Array<{ _id: string; title?: string; views: number; applied: number; interview: number; offer: number }>; usualReply: { medianHours: number } | null;
  funnel: { stage: string; count: number }[];
  applicationsPerDay: { day: string; count: number }[];
  caveat: string;
}
export type AbuseReport = { targetKind: "job"|"company"|"user"|"review"|"event-message"; targetId: string;
  category: "spam"|"fraud"|"harassment"|"misleading"|"other"; description: string };

const api = baseApi.injectEndpoints({ endpoints: builder => ({
  operationsOverview: builder.query<{ data: OpsOverview }, void>({
    query: () => "/operations/overview", providesTags: ["operations"],
  }),
  operationsRecords: builder.query<{ data: OpsRecords }, { kind: RecordKind; page: number; limit?: number; status?: string; search?: string }>({
    query: args => ({ url: "/operations/records", params: args }), providesTags: ["operations"],
  }),
  accountFacts: builder.query<FactsOf["users"], string>({ query: (id) => `/operations/details/users/${id}`, transformResponse: (answer: { data: FactsOf["users"] }) => answer.data, providesTags: ["operations"] }),
  companyFacts: builder.query<FactsOf["companies"], string>({ query: (id) => `/operations/details/companies/${id}`, transformResponse: (answer: { data: FactsOf["companies"] }) => answer.data, providesTags: ["operations"] }),
  jobFacts: builder.query<FactsOf["jobs"], string>({ query: (id) => `/operations/details/jobs/${id}`, transformResponse: (answer: { data: FactsOf["jobs"] }) => answer.data, providesTags: ["operations"] }),
  exportTable: builder.mutation<string, { kind: "invoices" | "audit"; status?: string; search?: string }>({ query: (params) => ({ url: "/operations/export", params, responseHandler: "text" }) }),
  operationsAction: builder.mutation<{ data: Record<string, unknown> }, OpsAction>({
    query: body => ({ url: "/operations/actions", method: "POST", body }),
    invalidatesTags: ["operations", "jobs", "billing", "company", "reviews"],
  }),
  recruiterAnalytics: builder.query<{ data: RecruiterAnalytics }, 30 | 90>({
    query: (days) => ({ url: "/operations/recruiter/analytics", params: { days } }), providesTags: ["analytics"],
  }),
  appearance: builder.query<{ data: Appearance }, void>({ query: () => "/appearance", providesTags: ["appearance"] }),
  saveAppearance: builder.mutation<{ data: Appearance }, Appearance>({
    query: body => ({ url: "/appearance", method: "PUT", body }), invalidatesTags: ["appearance", "operations"],
  }),
  submitAbuseReport: builder.mutation<{ data: { _id: string; status: string } }, AbuseReport>({
    query: body => ({ url: "/operations/reports", method: "POST", body }),
  }),
}) });
export const { useOperationsOverviewQuery, useOperationsRecordsQuery, useOperationsActionMutation, useAccountFactsQuery, useCompanyFactsQuery, useJobFactsQuery, useExportTableMutation,
  useRecruiterAnalyticsQuery, useSubmitAbuseReportMutation, useAppearanceQuery, useSaveAppearanceMutation } = api;
