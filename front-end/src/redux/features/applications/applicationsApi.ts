import { baseApi } from "@/src/redux/baseApi/baseApi";
import { Application, ApplicationStatus } from "@/src/types";

import type { StoryApplication } from "@/src/lib/applicationStory";
import type { PaidJob } from "@/src/lib/jobPresentation";
import type { ATSApplication, OfferTerms } from "@/src/redux/features/hiring/hiringApi";
export type ATSAction =
 | { action: "stage"; status: "under_review" | "shortlisted" | "interview" | "hired" | "rejected"; /** Only the team reads this. */ note?: string; /** Read by the candidate, with a rejection only. */ message?: string }
 | { action: "viewed" }
 | { action: "note"; text: string }
 | { action: "offer"; salary: number; currency: string; expiresAt: string; message?: string; period?: string; startDate?: string; contract?: string; trialMonths?: number; terms?: string; letterId?: string; /** Takes the place of the offer that is still open. */ change?: boolean }
 | { action: "offer-response"; decision: "accepted" | "declined" };
export interface AppliedJob extends PaidJob { _id: string; title: string; type?: string; author?: string; location?: string; locationType?: string; status?: string; applicationDeadline?: string; category?: string; subcategory?: string;
  company?: { _id: string; companyName?: string; companyLogo?: string; companySize?: string } | null }
/** An application as its sender gets it. */
export interface OwnApplication extends StoryApplication {
  _id: string; job_id: AppliedJob | null; resume_url?: string; cover_letter?: string; employer_message?: string; boostPaymentStatus?: "none" | "pending" | "paid" | "refunded"; paid_amount?: number;
  usualReply?: { medianHours: number } | null; screeningAnswers?: Array<{ questionId: string; question: string; type: string; answer: string | number | boolean }>;
}
export interface ApplicationPage extends Omit<OwnApplication, "offer"> {
  resumeName?: string; resumeSize?: number; conversationId?: string; contactId?: string;
  offer?: OfferTerms & { salary: number; currency: string; message?: string; expiresAt: string; status: "sent" | "accepted" | "declined" | "expired"; sentAt: string; respondedAt?: string; sentBy?: { _id: string; name?: string; image?: string } | null };
}
const applicationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // POST /applications - Apply to a job (Seeker)
    applyToJob: builder.mutation<
      Application,
      {
        job_id: string;
        cover_letter: string;
        resume_url: string;
        boost?: boolean;
        referral_code?: string;
        screening_answers?: Array<{ question_id: string; answer: string }>;
      }
    >({
      query: (body) => ({
        url: "/applications",
        method: "POST",
        body,
      }),
      invalidatesTags: ["applications", "jobs", "activities"],
    }),

    // GET /applications - Get user's applications
    getUserApplications: builder.query<OwnApplication[], void>({
      query: () => ({
        url: "/applications",
        method: "GET",
      }),
      transformResponse: (response: { data: OwnApplication[] }) => response.data,
      providesTags: ["applications"],
    }),
    getOwnApplication: builder.query<ApplicationPage, string>({
      query: (id) => `/applications/${id}`, transformResponse: (response: { data: ApplicationPage }) => response.data, providesTags: ["applications"],
    }),

    // GET /applications/recruiter - Get recruiter's applications
    getRecruiterApplications: builder.query<Application[], { status?: string }>({
      query: (params) => ({
        url: "/applications/recruiter",
        method: "GET",
        params,
      }),
      transformResponse: (response: { data: Application[] }) => response.data,
      providesTags: ["applications"],
    }),

    // PUT /applications/:applicationId/status - Update application status (Recruiter)
    updateApplicationStatus: builder.mutation<
      Application,
      {
        applicationId: string;
        status: ApplicationStatus;
        rejection_note?: string;
      }
    >({
      query: ({ applicationId, status, rejection_note }) => ({
        url: `/applications/${applicationId}/status`,
        method: "PUT",
        body: { status, rejection_note },
      }),
      invalidatesTags: (result, error, { applicationId }) => [
        { type: "applications", id: applicationId },
        "applications",
      ],
    }),

    // One ATS command endpoint for stage changes, private notes, offers and responses.
    updateATS: builder.mutation<{ data: ATSApplication }, { applicationId: string; body: ATSAction }>({
      query: ({ applicationId, body }) => ({ url: `/applications/${applicationId}`, method: "PATCH", body }),
      invalidatesTags: ["applications"],
    }),
    // Told to the candidate as "Viewed". No list reload: nothing the recruiter sees changes.
    markApplicationViewed: builder.mutation<unknown, string>({
      query: (applicationId) => ({ url: `/applications/${applicationId}`, method: "PATCH", body: { action: "viewed" } }),
    }),
    // DELETE /applications/:applicationId - Withdraw/delete application
    deleteApplication: builder.mutation<{ success: boolean }, string>({
      query: (applicationId) => ({
        url: `/applications/${applicationId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["applications"],
    }),
  }),
});

export const {
  useUpdateATSMutation,
  useMarkApplicationViewedMutation,
  useApplyToJobMutation,
  useGetUserApplicationsQuery,
  useGetOwnApplicationQuery,
  useUpdateApplicationStatusMutation,
  useDeleteApplicationMutation,
  useGetRecruiterApplicationsQuery,
} = applicationsApi;
