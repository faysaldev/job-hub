import { baseApi } from "@/src/redux/baseApi/baseApi";
import { Interview } from "../../../types";

export const interviewsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // POST /interviews - Schedule an interview
    scheduleInterview: builder.mutation<Interview, Partial<Interview>>({
      query: (data) => ({
        url: "/interviews",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["applications"],
    }),

    // GET /interviews/my - Get user's interviews
    getMyInterviews: builder.query<
      Interview[],
      { role?: "interviewer" | "interviewee" }
    >({
      query: (params) => ({
        url: "/interviews/my",
        method: "GET",
        params,
      }),
      transformResponse: (response: { data: Interview[] }) => response.data,
      providesTags: ["applications"],
    }),

    // PUT /interviews/:interviewId/status - Update interview status
    updateInterviewStatus: builder.mutation<
      Interview,
      { interviewId: string; status: string }
    >({
      query: ({ interviewId, status }) => ({
        url: `/interviews/${interviewId}/status`,
        method: "PUT",
        body: { status },
      }),
      invalidatesTags: ["applications"],
    }),
    saveInterviewScorecard: builder.mutation<{ data: Interview }, { interviewId: string; overall: number; recommendation: "strong_yes" | "yes" | "unsure" | "no" | "strong_no"; criteria: { label: string; score: number }[]; feedback?: string }>({
      query: ({ interviewId, ...body }) => ({ url: `/interviews/${interviewId}/scorecard`, method: "PATCH", body }),
      invalidatesTags: ["applications"],
    }),
    // PATCH /interviews/:interviewId/reschedule - Reschedule an interview
    rescheduleInterview: builder.mutation<
      Interview,
      { interviewId: string; date: string; start_time: string; end_time: string; timeZone?: string; meet_link?: string; interviewer?: string }
    >({
      query: ({ interviewId, ...data }) => ({
        url: `/interviews/${interviewId}/reschedule`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["applications"],
    }),
  }),
});

export const {
  useSaveInterviewScorecardMutation,
  useScheduleInterviewMutation,
  useGetMyInterviewsQuery,
  useUpdateInterviewStatusMutation,
  useRescheduleInterviewMutation,
} = interviewsApi;
