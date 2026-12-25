"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/src/components/feedback/StateViews";
import ReportButton from "@/src/components/jobs/ReportJobButton";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { Bars, Columns, Panel, Rows } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { counted } from "@/src/lib/stages";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";
import { useGetCompanyReviewsQuery, useReplyToReviewMutation, type PublicReview, type ReviewKind, type ReviewSummary, type ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { DIFFICULTY_LABELS, monthLabel, SCORE_LABELS } from "./reviewLabels";
import ReviewCard from "./ReviewCard";
import { Stars } from "./Stars";

function Answer({ review, canReply }: { review: PublicReview; canReply: boolean }) {
  const [editing, setEditing] = useState(false), [text, setText] = useState(review.reply?.text || ""), [save, { isLoading }] = useReplyToReviewMutation(), id = `answer-${review._id}`;
  const report = <ReportButton targetId={review._id} targetKind="review" boxed />;
  const send = async (value: string | null) => {
    try { await save({ id: review._id, text: value }).unwrap(); setEditing(false); if (value === null) setText(""); toast.success(value === null ? "Your answer is removed" : "Your answer is public now"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answer was not saved")); }
  };
  const remove = async () => { if (await confirmAction({ title: "Remove your answer?", description: "Visitors can no longer read it.", confirmLabel: "Remove it", danger: true })) void send(null); };
  if (!canReply || (review.reply && !editing)) return <div className="flex flex-wrap gap-2.5">{canReply && <><Button variant="outline" onClick={() => { setText(review.reply?.text || ""); setEditing(true); }}>Change answer</Button><Button variant="outline" disabled={isLoading} onClick={() => void remove()}>Remove answer</Button></>}{report}</div>;
  return <div className="flex flex-col gap-2.5"><form id={`${id}-form`} onSubmit={(event: FormEvent) => { event.preventDefault(); void send(text.trim()); }}><Field id={id} label={editing ? "Your answer" : "Answer in public"}><Textarea id={id} rows={3} required minLength={10} maxLength={2000} placeholder="Thank them, and say what you changed" value={text} onChange={(event) => setText(event.target.value)} /></Field></form>
    <div className="flex flex-wrap gap-2.5"><Button form={`${id}-form`} loading={isLoading}>Send answer</Button>{editing && <Button variant="outline" onClick={() => setEditing(false)}>Keep the old one</Button>}{report}</div></div>;
}
function Rating({ kind, summary }: { kind: ReviewKind; summary: ReviewSummary }) {
  const { reviews, interviews } = summary, scores = (Object.entries(reviews.scores) as Array<[ScoreName, number | null]>).flatMap(([name, value]) => value === null ? [] : [{ name: SCORE_LABELS[name], value, text: value.toFixed(1) }]);
  if (kind === "interview") return <Panel title="Interviews">{interviews.count ? <p className="text-field leading-relaxed text-ink"><strong>{interviews.positivePercent}%</strong> had a good interview with you. Most people find it <strong>{DIFFICULTY_LABELS[Math.round(interviews.difficulty || 3) - 1].toLowerCase()}</strong>.</p> : <p className="text-field text-ink-soft">No numbers yet.</p>}</Panel>;
  return <Panel title="Rating">{reviews.average !== null ? <><div className="flex items-center gap-4"><p className="text-notice leading-none font-bold tracking-[-.03em] text-ink">{reviews.average.toFixed(1)}</p><div className="space-y-1"><Stars value={reviews.average} /><p className="text-note text-ink-soft">From {counted(reviews.count, "review")}</p></div></div>{scores.length > 0 && <Bars items={scores} max={5} marks="Scores out of 5" />}</> : <p className="text-field text-ink-soft">No rating yet.</p>}</Panel>;
}
export default function EmployerReviews() { return <RecruiterLayout><Reviews /></RecruiterLayout>; }
function Reviews() {
  const { data: team, isLoading: teamLoading } = useGetTeamQuery(), workspace = team?.data.workspace, companyId = workspace?.company._id, [kind, setKind] = useState<ReviewKind>("review"), [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetCompanyReviewsQuery({ companyId: companyId || "", kind, page }, { skip: !companyId }), canReply = ["owner", "admin"].includes(workspace?.teamRole || "");
  return <div className="flex flex-col gap-6"><PageHeader title="Reviews">We read reviews before they appear, and never tell you who wrote them.</PageHeader>
    {team && !companyId && <EmptyState title="Your company comes first" description="People can only review a company that has a page." actionLabel="Set up your company" actionHref="/recruiter/company" />}
    {(teamLoading || companyId) && <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      <Tabs value={kind} onValueChange={(value) => { setKind(value as ReviewKind); setPage(1); }}><TabsList aria-label="Kind of review"><TabsTrigger value="review">Company reviews {data?.summary.reviews.count ?? ""}</TabsTrigger><TabsTrigger value="interview">Interview experiences {data?.summary.interviews.count ?? ""}</TabsTrigger></TabsList></Tabs>
      <ListState loading={teamLoading || isLoading} error={isError} retry={() => void refetch()} what="reviews" />
      {data && <Panel as="div">{data.reviews.length ? <Rows className={`*:py-6 *:first:pt-0 *:last:pb-0 ${isFetching ? "opacity-60" : ""}`}>{data.reviews.map((review) => <li key={review._id}><ReviewCard review={review} when={monthLabel(review.month)} replyFrom="You"><Answer key={review.reply?.at || "none"} review={review} canReply={canReply} /></ReviewCard></li>)}</Rows>
        : <p className="text-field text-ink-soft">Nothing here yet. We tell you when someone {kind === "review" ? "reviews your company" : "writes about an interview with you"}.</p>}{!canReply && data.reviews.length > 0 && <p className="text-note text-ink-soft">Only the owner and admins of your company can answer.</p>}</Panel>}
      {data && <Pager pagination={data.pagination} busy={isFetching} onPage={setPage} bare />}</>} side={data && <Rating kind={kind} summary={data.summary} />} />}
  </div>;
}
