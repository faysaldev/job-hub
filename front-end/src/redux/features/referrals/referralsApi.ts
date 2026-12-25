import { baseApi } from "@/src/redux/baseApi/baseApi";
export interface MyReferral { code: string; clicks: number; applied: number; inProgress: number; hired: number; closed: number; createdAt: string;
  job: { _id: string; title?: string; companyName?: string; open: boolean } | null }
export interface CompanyReferrals { totals: { clicks: number; applied: number; hired: number };
  referrals: Array<{ _id: string; referrer: string; image?: string; /** Someone on the hiring team. */ team?: boolean; clicks: number; applied: number; inProgress: number; hired: number; closed: number; job: { _id?: string; title: string } }> }
const data = <T,>(response: { data: T }) => response.data;
const referralsApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  createReferral: builder.mutation<{ code: string }, string>({ query: (jobId) => ({ url: "/referrals", method: "POST", body: { jobId } }), transformResponse: data, invalidatesTags: ["referrals"] }),
  recordReferralVisit: builder.mutation<{ valid: boolean }, { code: string; jobId: string }>({ query: ({ code, jobId }) => ({ url: `/referrals/${encodeURIComponent(code)}/visit`, method: "POST", body: { jobId } }), transformResponse: data }),
  getMyReferrals: builder.query<MyReferral[], void>({ query: () => "/referrals/mine", transformResponse: (response: { data: { referrals: MyReferral[] } }) => response.data.referrals, providesTags: ["referrals"] }),
  getCompanyReferrals: builder.query<CompanyReferrals, void>({ query: () => "/referrals/company", transformResponse: data, providesTags: ["referrals", "applications"] }),
}) });
export const { useCreateReferralMutation, useRecordReferralVisitMutation, useGetMyReferralsQuery, useGetCompanyReferralsQuery } = referralsApi;
