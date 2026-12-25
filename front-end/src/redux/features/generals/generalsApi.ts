/* eslint-disable @typescript-eslint/no-explicit-any */
import { baseApi } from "@/src/redux/baseApi/baseApi";
import type { NextInterview } from "@/src/components/dashboard/parts";
import type { DayCount } from "@/src/lib/stages";
import { ApiResponse, Job } from "@/src/types";

export interface DiscoveryJob {
  _id: string;
  title: string;
  location?: string;
  type?: string;
  locationType?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: string;
  salaryCurrency?: string;
  createdAt?: string;
  company?: { companyName?: string; companyLogo?: string };
  bannerUrl?: string;
  skills?: string[];
  postedAt?: string;
}

export interface DiscoveryCompany {
  _id: string; companyName: string; companyLogo?: string; industries?: string; companyLocation?: string; companySize?: string; description?: string; openJobs?: number;
  reviewStats?: { average?: number | null; reviews?: number }; verification?: { status?: string };
}
export interface DiscoveryReview {
  _id: string; title?: string; pros: string; rating: number; role: string; employment?: "current" | "former";
  company: { _id: string; companyName: string; companyLogo?: string };
}

export interface DiscoveryPayload {
  companies?: DiscoveryCompany[];
  reviews?: DiscoveryReview[];
  topJobs: DiscoveryJob[];
  categoryStats: CategoryStat[];
  totals: { jobs: number; companies: number };
  locations: Array<{ name: string; count: number }>;
}

export interface HeaderStats {
  unreadNotificationsCount: number;
  savedJobsCount: number;
  /** What is still open, for the numbers in the side menu. Which ones depends on the kind of account. */
  menu?: { interviews?: number; messages?: number; companies?: number; reviews?: number; reports?: number; support?: number; applications?: number; offers?: number; applicants?: number; company?: { name: string; logo?: string; plan: string } };
}

export interface CategoryStat {
  category: string;
  count: number;
}

export interface SubcategoryStat {
  subcategory: string;
  count: number;
}

interface DashboardJob { _id: string; title: string; company?: { _id?: string; companyName?: string; companyLogo?: string } | null }
interface StageCount { stage: string; count: number }
export type ProfileGap = "headline" | "skills" | "experience" | "resume" | "about" | "projects" | "education" | "photo" | "location";
export interface SeekerDashboardStats {
  profileStrength: number;
  profileGaps: ProfileGap[];
  resumeLink: string;
  applications: { total: number; thisWeek: number; hired: number; stages: StageCount[]; perWeek: DayCount[] };
  /** Only interviews that are still ahead. */
  interviews: { total: number; next: Array<NextInterview & { application_id?: string; endAt?: string; interviewer?: { name?: string } | null; job_id?: DashboardJob | null }> };
  waiting: { interviewTimes: number; jobOffers: number; talkOffers: number; tests: number; messages: number };
  recent: Array<{ _id: string; status: string; viewedAt?: string; createdAt: string; updatedAt: string; job_id?: DashboardJob | null; offer?: { status?: string; expiresAt?: string }; interviewAt?: string; chooseTime?: boolean }>;
  waitingFor: Array<{ kind: "job-offer" | "interview-time" | "talk-offer" | "test"; id: string; company: string; title?: string; until?: string }>;
  /** Saved jobs that can still be applied to, for less than two weeks. */
  closing: Array<DashboardJob & { applicationDeadline: string }>;
}

export interface ContactFormData {
  fullName: string;
  email: string;
  department: string;
  subject: string;
  message: string;
}

export interface RecruiterDashboardStats {
  activeJobs: { total: number; percentage: number };
  /** `percentage` compares the last 30 days with the 30 before. */
  applicants: { total: number; percentage: number; recent: number; previous: number; stages: StageCount[]; perDay: DayCount[];
    newest: Array<{ _id: string; status: string; createdAt: string; viewedAt?: string; applicant?: { _id: string; name: string; image?: string } | null; job_id?: { title: string } | null; match?: { score: number } | null }> };
  avgSalary: number;
  avgSalaryCurrency?: string;
  openJobs: number;
  scheduledJobs: number;
  publishedJobs: number;
  quota: { used: number; limit: number; overLimit: number };
  /** Only interviews that are still ahead. */
  interviews: { total: number; next: Array<NextInterview & { job_id?: { title: string } | null; application_id?: string; round?: string; interviewee?: { name: string; image?: string } | null }> };
  /** The newest open jobs with the people at each stage. */
  jobs: Array<{ _id: string; title: string; applicationDeadline?: string; stages: Record<string, number> }>;
  /** Talks this person held and has not rated. */
  toRate: Array<{ _id: string; endAt: string; interviewee?: { name: string } | null }>;
  unread: Array<{ _id: string; at: string; name?: string }>;
  planName: string;
  waiting: { newApplicants: number; toFinish: number; offersOut: number; offersAccepted: number; drafts: number; messages: number };
  closing: Array<{ _id: string; title: string; applicationDeadline: string; applicants: number }>;
  teamRole: "owner" | "admin" | "recruiter" | "interviewer";
}

export const generalsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /generals/skills - Shared skill names for suggestions
    getSkills: builder.query<string[], void>({
      query: () => "/generals/skills",
      transformResponse: (response: { data: string[] }) => response.data,
      keepUnusedDataFor: 3600,
    }),
    // GET /generals/header-stats - Get unread notifications and saved jobs count
    getHeaderStats: builder.query<HeaderStats, void>({
      query: () => ({
        url: "/generals/header-stats",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<HeaderStats>) => response.data,
      providesTags: ["notifications", "savedJobs", "applications", "interviews", "talent", "operations"],
    }),

    // Homepage data in one read instead of top-jobs + category-stats.
    getDiscovery: builder.query<DiscoveryPayload, void>({
      query: () => ({ url: "/generals/discovery", method: "GET" }),
      transformResponse: (response: ApiResponse<DiscoveryPayload>) => response.data,
      providesTags: ["jobs"],
      keepUnusedDataFor: 120,
    }),

    // GET /generals/category-stats - Get job count by category
    getCategoryStats: builder.query<CategoryStat[], void>({
      query: () => ({
        url: "/generals/category-stats",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<CategoryStat[]>) =>
        response.data,
    }),

    // GET /generals/subcategory-stats - Get job count by subcategory
    getSubcategoryStats: builder.query<SubcategoryStat[], void>({
      query: () => ({
        url: "/generals/subcategory-stats",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<SubcategoryStat[]>) =>
        response.data,
    }),

    // GET /generals/top-jobs - Get top trending or latest jobs
    getTopJobs: builder.query<Job[], void>({
      query: () => ({
        url: "/generals/top-jobs",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<Job[]>) => response.data,
      providesTags: ["jobs"],
    }),

    // GET /generals/seeker-dashboard-stats - Get stats for seeker dashboard
    getSeekerDashboardStats: builder.query<SeekerDashboardStats, void>({
      query: () => ({
        url: "/generals/seeker-dashboard-stats",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<SeekerDashboardStats>) =>
        response.data,
      providesTags: ["applications", "jobs", "activities", "jobSeekerProfile", "messages", "interviews", "skillTests", "talent"],
    }),

    // GET /generals/applied-job-ids - Get IDs of jobs user has applied for
    getAppliedJobIds: builder.query<string[], void>({
      query: () => ({
        url: "/generals/applied-job-ids",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<string[]>) => response.data,
      providesTags: ["applications"],
    }),

    // GET /generals/saved-job-ids - Get IDs of jobs user has saved
    getSavedJobIds: builder.query<string[], void>({
      query: () => ({
        url: "/generals/saved-job-ids",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<string[]>) => response.data,
      providesTags: ["savedJobs"],
    }),

    // POST /generals/contact - Submit contact form
    submitContactForm: builder.mutation<any, ContactFormData>({
      query: (body) => ({
        url: "/generals/contact",
        method: "POST",
        body,
      }),
    }),

    // GET /generals/recruiter-dashboard-stats - Get stats for recruiter dashboard
    getRecruiterDashboardStats: builder.query<RecruiterDashboardStats, void>({
      query: () => ({
        url: "/generals/recruiter-dashboard-stats",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<RecruiterDashboardStats>) =>
        response.data,
      providesTags: ["applications", "jobs", "messages", "interviews", "billing"],
    }),
  }),
});

export const {
  useGetSkillsQuery,
  useGetDiscoveryQuery,
  useGetHeaderStatsQuery,
  useGetCategoryStatsQuery,
  useGetSubcategoryStatsQuery,
  useGetTopJobsQuery,
  useGetSeekerDashboardStatsQuery,
  useGetAppliedJobIdsQuery,
  useSubmitContactFormMutation,
  useGetRecruiterDashboardStatsQuery,
  useGetSavedJobIdsQuery,
} = generalsApi;
