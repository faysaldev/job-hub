import { baseApi } from "@/src/redux/baseApi/baseApi";

export interface InviteSlot { date: string; startAt: string; endAt: string; start_time: string; end_time: string }
type Person = { _id: string; name?: string; image?: string } | null;
export interface InterviewInvite {
  _id: string; application_id: string; status: "open" | "booked"; durationMinutes: number; type: string; round?: string; note?: string; timeZone: string; expiresAt: string; createdAt?: string;
  slots: InviteSlot[]; interview_id?: string; bookedFor?: string; job_id: { _id: string; title?: string } | null;
  companyId: { _id: string; companyName?: string; companyLogo?: string } | null; interviewer: Person | string; interviewee: Person | string;
}
export interface NewInvite { application_id: string; interviewer?: string; durationMinutes: number; type: string; round?: string; meet_link?: string; note?: string; timeZone: string;
  windows: Array<{ date: string; start_time: string; end_time: string }> }

const invitesApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getInterviewInvites: builder.query<InterviewInvite[], void>({
    query: () => "/interviews/invites", transformResponse: (response: { data: { invites: InterviewInvite[] } }) => response.data.invites, providesTags: ["interviews", "applications"],
  }),
  createInterviewInvite: builder.mutation<{ data: InterviewInvite }, NewInvite>({ query: (body) => ({ url: "/interviews/invites", method: "POST", body }), invalidatesTags: ["interviews", "applications"] }),
  bookInterview: builder.mutation<unknown, { id: string; startAt: string }>({
    // A refusal usually means someone else took the time, so the list is read again either way.
    query: ({ id, startAt }) => ({ url: `/interviews/invites/${id}/book`, method: "POST", body: { startAt } }), invalidatesTags: ["interviews", "applications"],
  }),
  cancelInterviewInvite: builder.mutation<unknown, string>({ query: (id) => ({ url: `/interviews/invites/${id}`, method: "DELETE" }), invalidatesTags: ["interviews"] }),
  getInterviewCalendar: builder.mutation<string, string>({ query: (id) => ({ url: `/interviews/${id}/calendar.ics`, responseHandler: "text" }) }),
}) });
export const { useGetInterviewInvitesQuery, useCreateInterviewInviteMutation, useBookInterviewMutation, useCancelInterviewInviteMutation, useGetInterviewCalendarMutation } = invitesApi;
