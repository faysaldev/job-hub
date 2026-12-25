import { baseApi } from "@/src/redux/baseApi/baseApi";
import type { Paging } from "@/src/redux/features/matching/matchingApi";

export type ReviewKind = "review" | "interview";
export type ScoreName = "culture" | "pay" | "balance" | "management" | "growth";
interface Content {
  role: string; rating?: number; scores?: Partial<Record<ScoreName, number>>; title?: string; pros?: string; cons?: string; recommend?: boolean;
  employment?: "current" | "former"; experience?: "positive" | "neutral" | "negative"; difficulty?: number;
  outcome?: "offer" | "no_offer" | "withdrew" | "waiting"; process?: string; questions?: string[];
}
export interface PublicReview extends Content { _id: string; kind: ReviewKind; month: string; reply?: { text: string; at: string } }
export interface MyReview extends Content {
  _id: string; kind: ReviewKind; status: "pending" | "published" | "rejected"; createdAt: string; reply?: { text: string; at: string };
  moderation?: { reason?: string; closed?: boolean }; companyId: { _id: string; companyName?: string; companyLogo?: string } | null;
}
export type ReviewDraft = Content & { kind: ReviewKind };
export interface ReviewSummary {
  reviews: { count: number; average: number | null; recommendPercent: number | null; distribution: Array<{ stars: number; count: number }>;
    scores: Record<ScoreName, number | null> };
  interviews: { count: number; difficulty: number | null; positivePercent: number | null };
}
export interface CompanyReviews { reviews: PublicReview[]; pagination: Paging; summary: ReviewSummary }
export interface ReplyTime { medianHours: number; replyPercent: number | null; replies: number }

const data = <T,>(response: { data: T }) => response.data;
const reviewsApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getCompanyReviews: builder.query<CompanyReviews, { companyId: string; kind: ReviewKind; page?: number; sort?: string }>({
    query: ({ companyId, ...params }) => ({ url: `/reviews/company/${companyId}`, params }), transformResponse: data, providesTags: ["reviews"],
  }),
  getMyReviews: builder.query<MyReview[], void>({
    query: () => "/reviews/mine", transformResponse: (response: { data: { reviews: MyReview[] } }) => response.data.reviews, providesTags: ["reviews"],
  }),
  saveReview: builder.mutation<MyReview, { id?: string; companyId: string; draft: ReviewDraft }>({
    query: ({ id, companyId, draft }) => ({ url: id ? `/reviews/${id}` : "/reviews", method: id ? "PUT" : "POST", body: id ? draft : { ...draft, companyId } }),
    transformResponse: data, invalidatesTags: ["reviews", "company"],
  }),
  deleteReview: builder.mutation<unknown, string>({ query: (id) => ({ url: `/reviews/${id}`, method: "DELETE" }), invalidatesTags: ["reviews", "company"] }),
  replyToReview: builder.mutation<unknown, { id: string; text: string | null }>({
    query: ({ id, text }) => ({ url: `/reviews/${id}/reply`, method: text === null ? "DELETE" : "PUT", ...(text === null ? {} : { body: { text } }) }), invalidatesTags: ["reviews"],
  }),
  getReplyTime: builder.query<ReplyTime | null, string>({
    query: (companyId) => `/recruiter-company/${companyId}/reply-time`, transformResponse: (response: { data: { replies: ReplyTime | null } }) => response.data.replies,
    providesTags: ["applications"],
  }),
}) });
export const { useGetCompanyReviewsQuery, useGetMyReviewsQuery, useSaveReviewMutation, useDeleteReviewMutation, useReplyToReviewMutation,
  useGetReplyTimeQuery } = reviewsApi;
