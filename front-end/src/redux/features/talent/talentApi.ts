import { baseApi } from "@/src/redux/baseApi/baseApi";
import type { Match } from "@/src/lib/match";
import type { Paging } from "@/src/redux/features/matching/matchingApi";

export const PAY_PERIODS = ["hourly", "daily", "weekly", "monthly", "yearly"] as const;
export interface OfferPay { salaryMin: number; salaryMax: number; currency: string; period: typeof PAY_PERIODS[number] }
export interface TalentPerson { talentId: string; designation?: string; skills: string[]; experienceLevel?: string; totalExperience?: string; userLocation?: string; availability?: string; jobType?: string;
  badges: string[]; expectedPay?: { min: number; max?: number; currency: string }; match?: Match }
export type OfferStatus = "sent" | "accepted" | "declined" | "expired" | "withdrawn";
interface Offer extends OfferPay { _id: string; title: string; message: string; status: OfferStatus; createdAt: string; expiresAt: string; answeredAt?: string; jobId?: { _id: string; title?: string; type?: string; location?: string; locationType?: string } | null }
export interface SentOffer extends Offer { seen: { designation?: string; skills: string[] }; person?: { _id?: string; name: string; email?: string; image?: string; profileId?: string } }
export interface ReceivedOffer extends Offer { companyId: { _id: string; companyName?: string; companyLogo?: string } | null }
export interface MonthlyPlan { limit: number; used: number }
export interface NewOffer extends OfferPay { talentId: string; jobId?: string; title: string; message: string }
export interface TalentFilters { jobId?: string; skill?: string; location?: string; experienceLevel?: string; page?: number }

const data = <T,>(response: { data: T }) => response.data;
const talentApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getTalent: builder.query<{ people: TalentPerson[]; pagination: Paging; plan: MonthlyPlan }, TalentFilters>({ query: (params) => ({ url: "/talent", params }), transformResponse: data, providesTags: ["talent"] }),
  getSentOffers: builder.query<{ offers: SentOffer[]; plan: MonthlyPlan }, void>({ query: () => "/talent/offers", transformResponse: data, providesTags: ["talent"] }),
  sendOffer: builder.mutation<unknown, NewOffer>({ query: (body) => ({ url: "/talent/offers", method: "POST", body }), invalidatesTags: ["talent", "billing"] }),
  withdrawOffer: builder.mutation<unknown, string>({ query: (id) => ({ url: `/talent/offers/${id}`, method: "DELETE" }), invalidatesTags: ["talent"] }),
  getMyOffers: builder.query<ReceivedOffer[], void>({ query: () => "/talent/offers/mine", transformResponse: (response: { data: { offers: ReceivedOffer[] } }) => response.data.offers, providesTags: ["talent"] }),
  answerOffer: builder.mutation<unknown, { id: string; answer: "accept" | "decline" }>({ query: ({ id, answer }) => ({ url: `/talent/offers/${id}/answer`, method: "POST", body: { answer } }), invalidatesTags: ["talent", "conversations"] }),
}) });
export const { useGetTalentQuery, useGetSentOffersQuery, useSendOfferMutation, useWithdrawOfferMutation, useGetMyOffersQuery, useAnswerOfferMutation } = talentApi;
