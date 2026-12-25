import { baseApi } from "@/src/redux/baseApi/baseApi";
import type { Match } from "@/src/lib/match";
import type { ResumeSuggestions } from "@/src/lib/resumeAutofill";

export interface Paging { page: number; limit: number; total: number; totalPages: number }
export interface RecommendedJob {
  _id: string; title: string; type?: string; location?: string; locationType?: string; experienceLevel?: string; skills?: string[];
  salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string; publishedAt?: string; createdAt?: string;
  company?: { companyName?: string; companyLogo?: string } | null; match: Match;
}
export interface SuggestedCandidate {
  _id: string; name: string; image?: string | null; designation?: string; userLocation?: string; skills?: string[]; experienceLevel?: string;
  totalExperience?: string; availability?: string; jobType?: string; match: Match; bookmark: "none" | "saved" | "shortlisted";
}
export interface PaySummary { jobs: number; low: number; median: number; high: number }
export interface SalaryInsights {
  currency: string; currencies: Array<{ code: string; jobs: number }>; minimumJobs: number;
  /** Null until there are enough jobs from enough companies. */
  overall: PaySummary | null; levels: Array<PaySummary & { level: string }>; places: Array<PaySummary & { place: string }>;
}
export interface SalaryFilters { q?: string; category?: string; subcategory?: string; experienceLevel?: string; country?: string; currency?: string }

const data = <T,>(response: { data: T }) => response.data;
const matchingApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getRecommendedJobs: builder.query<{ needsSkills: boolean; jobs: RecommendedJob[]; pagination: Paging }, { page?: number; limit?: number; sort?: "newest" }>({
    query: (params) => ({ url: "/job-seekers/recommended-jobs", params }), transformResponse: data,
    providesTags: ["jobSeekerProfile", "jobs", "applications"],
  }),
  getJobMatches: builder.query<{ needsSkills: boolean; matches: Record<string, Match | null> }, string[]>({
    query: (ids) => ({ url: "/job/matches", params: { ids: ids.join(",") } }), transformResponse: data, providesTags: ["jobSeekerProfile", "jobs"],
  }),
  getSuggestedCandidates: builder.query<{ needsSkills: boolean; candidates: SuggestedCandidate[]; pagination: Paging; plan?: { limit: number; hidden: number } }, { jobId: string; page?: number }>({
    query: ({ jobId, page }) => ({ url: `/job/${jobId}/candidates`, params: { page, limit: 20 } }), transformResponse: data,
    providesTags: ["jobSeekerProfile", "jobs", "applications"],
  }),
  getSalaryInsights: builder.query<SalaryInsights, SalaryFilters>({
    query: (params) => ({ url: "/generals/salary-insights", params }), transformResponse: data, providesTags: ["jobs"],
  }),
  parseResume: builder.mutation<ResumeSuggestions, string>({
    query: (resume) => ({ url: "/job-seekers/resume/parse", method: "POST", body: { resume } }), transformResponse: data,
  }),
}) });
export const { useGetRecommendedJobsQuery, useGetJobMatchesQuery, useGetSuggestedCandidatesQuery, useGetSalaryInsightsQuery,
  useParseResumeMutation } = matchingApi;
