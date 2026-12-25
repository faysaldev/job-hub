"use client";
import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import ReportButton from "@/src/components/jobs/ReportJobButton";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";
import { useGetCompanyReviewsQuery, useReplyToReviewMutation, type PublicReview, type ReviewKind } from "@/src/redux/features/reviews/reviewsApi";
import { monthLabel } from "./reviewLabels";
import ReviewCard from "./ReviewCard";
import { confirmAction } from "@/src/lib/confirm";

function Reply({ review }: { review: PublicReview }) {
  const [text, setText] = useState<string | null>(null);
  const [save, { isLoading }] = useReplyToReviewMutation();
  const send = async (value: string | null) => {
    try { await save({ id: review._id, text: value }).unwrap(); setText(null); toast.success(value === null ? "Reply removed" : "Reply published"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to save the reply")); }
  };
  if (text === null) return <div className="mt-3 flex gap-2"><Button variant="outline" type="button" onClick={() => setText(review.reply?.text || "")}>{review.reply ? "Edit reply" : "Reply"}</Button>
    {review.reply && <Button variant="outline" type="button" disabled={isLoading} onClick={async () => { if (await confirmAction({ title: "Remove your reply?", description: "Visitors will no longer see it.", confirmLabel: "Remove reply", danger: true })) void send(null); }}>Remove reply</Button>}</div>;
  return <form className="mt-3 space-y-2" onSubmit={(event: FormEvent) => { event.preventDefault(); void send(text); }}>
    <label className={ui.label}>Your public reply<Textarea className="mt-1.5" autoFocus rows={4} required minLength={10} maxLength={2000} value={text} onChange={(event) => setText(event.target.value)} /></label>
    <div className="flex gap-2"><Button disabled={isLoading}>Publish reply</Button><Button variant="outline" type="button" onClick={() => setText(null)}>Cancel</Button></div></form>;
}
export default function EmployerReviews() {
  const { data: team, isLoading: teamLoading } = useGetTeamQuery();
  const workspace = team?.data.workspace;
  const companyId = workspace?.company._id;
  const [kind, setKind] = useState<ReviewKind>("review");
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetCompanyReviewsQuery({ companyId: companyId || "", kind, page }, { skip: !companyId });
  const canReply = workspace?.teamRole === "owner" || workspace?.teamRole === "admin";
  return <RecruiterLayout><div className="max-w-4xl space-y-6 pb-12">
    <PageHeader kicker="Hiring workspace" title="Reviews">Reviews are checked by JobHub before they appear and never name their author. A calm, specific reply helps candidates decide.</PageHeader>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of review">{(["review", "interview"] as const).map((value) => <button key={value} type="button" aria-pressed={kind === value} className={kind === value ? ui.primary : ui.secondary}
      onClick={() => { setKind(value); setPage(1); }}>{value === "review" ? "Company reviews" : "Interview experiences"}{data && ` (${data.summary[value === "review" ? "reviews" : "interviews"].count})`}</button>)}</div>
    <ListState loading={teamLoading || isLoading} error={isError} retry={() => void refetch()} what="reviews" />
    {!teamLoading && !companyId && <Empty>Create your company profile first.</Empty>}
    {data && !data.reviews.length && <Empty>Nothing here yet. We will tell you when someone shares {kind === "review" ? "a review" : "an interview experience"}.</Empty>}
    {!!data?.reviews.length && <div className={`${ui.card} divide-y divide-line py-0`}>{data.reviews.map((review) => <ReviewCard key={review._id} review={review} when={monthLabel(review.month)} replyFrom="your company">
      {canReply && <Reply review={review} />}<ReportButton targetId={review._id} targetKind="review" light /></ReviewCard>)}<Pager pagination={data.pagination} busy={isFetching} onPage={setPage} /></div>}
    {data && !canReply && <p className="text-sm text-ink-soft">Only the owner and company admins can reply.</p>}
  </div></RecruiterLayout>;
}
