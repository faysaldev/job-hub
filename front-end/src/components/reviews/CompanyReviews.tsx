"use client";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useEffect, useState } from "react";
import Link from "next/link";
import ReportButton from "@/src/components/jobs/ReportJobButton";
import { Panel, Rows } from "@/src/components/public/blocks";
import { ListState } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { signInPath } from "@/src/lib/signIn";
import { useAuth } from "@/src/hooks/useAuth";
import { useGetCompanyReviewsQuery, useGetMyReviewsQuery, type ReviewKind } from "@/src/redux/features/reviews/reviewsApi";
import { DIFFICULTY_LABELS, monthLabel } from "./reviewLabels";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";

export default function CompanyReviews({ companyId, companyName, kind, onKind }: { companyId: string; companyName: string; kind: ReviewKind; onKind: (kind: ReviewKind) => void }) {
  const { isJobSeeker, isAuthenticated, sessionChecked } = useAuth();
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const { data, isLoading, isFetching, isError, refetch } = useGetCompanyReviewsQuery({ companyId, kind, page, ...(kind === "review" ? { sort } : {}) });
  const { data: mine } = useGetMyReviewsQuery(undefined, { skip: !sessionChecked || !isJobSeeker });
  const existing = mine?.find((row) => row.kind === kind && row.companyId?._id === companyId);
  useEffect(() => { setPage(1); setWriting(false); }, [kind]);
  const reviews = data?.summary.reviews, interviews = data?.summary.interviews, about = kind === "review";
  const other = about ? interviews?.count : reviews?.count;
  return <Panel id="reviews" className="scroll-mt-24" title={about ? "What people say" : "How interviews went"} action={isJobSeeker ? !writing && <Button type="button" variant="outline" onClick={() => setWriting(true)}>{existing ? "Edit yours" : about ? "Write a review" : "Share an interview"}</Button> :
    !isAuthenticated && <Link className={buttonVariants({ variant: "outline" })} href={signInPath(`/company/${companyId}`)}>{about ? "Write a review" : "Share an interview"}</Link>}>
    {writing && <ReviewForm key={`${kind}-${existing?._id}`} kind={kind} companyId={companyId} companyName={companyName} existing={existing} onDone={() => setWriting(false)} />}
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="reviews" />
    {data && <>
      {!about && !!interviews?.count && <p className="rounded-xl bg-gray-100 px-4 py-3.5 text-sm text-ink"><strong>{interviews.positivePercent}%</strong> had a good interview. Usual difficulty: <strong>{DIFFICULTY_LABELS[Math.round(interviews.difficulty || 3) - 1].toLowerCase()}</strong>.</p>}
      {about && data.reviews.length > 1 && <NativeSelect aria-label="Sort reviews by" className="w-auto self-start" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
        <option value="newest">Newest first</option><option value="highest">Highest rating first</option><option value="lowest">Lowest rating first</option></NativeSelect>}
      {data.reviews.length > 0 && <Rows label={about ? "Reviews" : "Interviews"} className={`*:first:pt-1 *:last:pb-0 ${isFetching ? "opacity-60" : ""}`}>{data.reviews.map((review) => <li key={review._id}><ReviewCard review={review} when={monthLabel(review.month)} replyFrom={companyName}>
        <ReportButton targetId={review._id} targetKind="review" light /></ReviewCard></li>)}</Rows>}
      {!data.reviews.length && <p className="text-field text-ink-soft">{about ? "No reviews yet. If you worked here, yours would be the first." : "Nobody has written about an interview here yet."}</p>}
      <Pager pagination={data.pagination} busy={isFetching} onPage={setPage} />
      <button type="button" onClick={() => onKind(about ? "interview" : "review")} className="min-h-8 cursor-pointer self-start text-sm font-bold text-brand-700 hover:underline">{about ? `Interview experiences (${other || 0})` : `Reviews from people who worked here (${other || 0})`}</button>
    </>}
  </Panel>;
}
