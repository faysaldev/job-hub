"use client";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState } from "react";
import Link from "next/link";
import ReportButton from "@/src/components/jobs/ReportJobButton";
import { ListState, ui } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { signInPath } from "@/src/lib/signIn";
import { useAuth } from "@/src/hooks/useAuth";
import { useGetCompanyReviewsQuery, useGetMyReviewsQuery, type ReviewKind, type ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { DIFFICULTY_LABELS, SCORE_LABELS, monthLabel } from "./reviewLabels";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import { Stars } from "./Stars";

export default function CompanyReviews({ companyId, companyName }: { companyId: string; companyName: string }) {
  const { isJobSeeker, isAuthenticated, sessionChecked } = useAuth();
  const [kind, setKind] = useState<ReviewKind>("review");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const { data, isLoading, isFetching, isError, refetch } = useGetCompanyReviewsQuery({ companyId, kind, page, ...(kind === "review" ? { sort } : {}) });
  const { data: mine } = useGetMyReviewsQuery(undefined, { skip: !sessionChecked || !isJobSeeker });
  const existing = mine?.find((row) => row.kind === kind && row.companyId?._id === companyId);
  const pick = (next: ReviewKind) => { setKind(next); setPage(1); setWriting(false); };
  const reviews = data?.summary.reviews, interviews = data?.summary.interviews;
  const tab = (value: ReviewKind, label: string, count?: number) => <button type="button" aria-pressed={kind === value} onClick={() => pick(value)}
    className={`rounded-full border px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${kind === value ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-gray-50"}`}>{label}{count !== undefined && ` (${count})`}</button>;
  return <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-36 rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="reviews-title" className="text-xl font-semibold text-ink">Reviews and interviews</h2>
      {isJobSeeker ? !writing && <Button type="button" onClick={() => setWriting(true)}>{existing ? "Edit yours" : kind === "review" ? "Write a review" : "Share an interview"}</Button> :
        !isAuthenticated && <Link className={ui.secondary} href={signInPath(`/company/${companyId}`)}>Sign in to write a review</Link>}</div>
    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Kind of review">{tab("review", "Company reviews", reviews?.count)}{tab("interview", "Interview experiences", interviews?.count)}</div>
    {writing && <div className="mt-5"><ReviewForm key={`${kind}-${existing?._id}`} kind={kind} companyId={companyId} companyName={companyName} existing={existing} onDone={() => setWriting(false)} /></div>}
    <div className="mt-5"><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="reviews" /></div>
    {data && <>
      {kind === "review" && !!reviews?.count && <div className="grid gap-6 rounded-xl bg-canvas p-5 sm:grid-cols-2">
        <div><p className="flex items-center gap-3 text-4xl font-semibold text-ink">{reviews.average?.toFixed(1)} <Stars value={reviews.average || 0} size={20} /></p>
          <p className="mt-2 text-sm text-ink-soft">{reviews.recommendPercent}% would recommend working here</p>
          <ul className="mt-3 space-y-1">{reviews.distribution.map(({ stars, count }) => <li key={stars} className="flex items-center gap-2 text-xs text-ink-soft"><span className="w-12 whitespace-nowrap">{stars} {stars === 1 ? "star" : "stars"}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200" aria-hidden="true"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(count / reviews.count) * 100}%` }} /></span><span className="w-6 text-right tabular-nums">{count}</span></li>)}</ul></div>
        <dl className="space-y-2 self-center text-sm">{(Object.entries(reviews.scores) as [ScoreName, number | null][]).filter(([, value]) => value !== null).map(([name, value]) =>
          <div key={name} className="flex items-center justify-between gap-3"><dt className="text-ink-soft">{SCORE_LABELS[name]}</dt><dd className="font-semibold tabular-nums text-ink">{value!.toFixed(1)}</dd></div>)}</dl></div>}
      {kind === "interview" && !!interviews?.count && <p className="rounded-xl bg-canvas p-5 text-sm text-ink"><strong className="text-ink">{interviews.positivePercent}%</strong> had a positive interview. Usual difficulty: <strong className="text-ink">{DIFFICULTY_LABELS[Math.round(interviews.difficulty || 3) - 1].toLowerCase()}</strong>.</p>}
      {kind === "review" && data.reviews.length > 1 && <label className="mt-4 flex items-center justify-end gap-2 text-sm text-ink-soft">Sort by<NativeSelect className="mt-1.5" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
        <option value="newest">Newest</option><option value="highest">Highest rating</option><option value="lowest">Lowest rating</option></NativeSelect></label>}
      <div className={`divide-y divide-line ${isFetching ? "opacity-60" : ""}`}>{data.reviews.map((review) => <ReviewCard key={review._id} review={review} when={monthLabel(review.month)} replyFrom={companyName}>
        <ReportButton targetId={review._id} targetKind="review" light /></ReviewCard>)}</div>
      {!data.reviews.length && <p className="py-8 text-center text-sm text-ink-soft">{kind === "review" ? "No reviews yet. If you worked here, yours would be the first." : "No interview experiences yet."}</p>}
      <Pager pagination={data.pagination} busy={isFetching} onPage={setPage} />
    </>}
  </section>;
}
