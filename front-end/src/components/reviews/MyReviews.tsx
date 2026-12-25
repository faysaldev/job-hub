"use client";
import { Button } from "@/src/components/ui/button";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useDeleteReviewMutation, useGetMyReviewsQuery, type MyReview } from "@/src/redux/features/reviews/reviewsApi";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import { confirmAction } from "@/src/lib/confirm";

const STATUS = { pending: ["Waiting for approval", "bg-amber-100 text-amber-900"], published: ["Published", "bg-emerald-100 text-emerald-900"], rejected: ["Not published", "bg-red-100 text-red-900"] } as const;
export default function MyReviews() {
  const { data = [], isLoading, isError, refetch } = useGetMyReviewsQuery();
  const [remove, { isLoading: removing }] = useDeleteReviewMutation();
  const [editing, setEditing] = useState<string | null>(null);
  const drop = async (row: MyReview) => {
    if (!await confirmAction({ title: "Delete this review?", description: "This cannot be undone.", confirmLabel: "Delete review", danger: true })) return;
    try { await remove(row._id).unwrap(); toast.success("Review deleted"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to delete the review")); }
  };
  return <JobSeekerLayout><div className="max-w-4xl space-y-6 pb-12">
    <PageHeader kicker="My career" title="My reviews" action={<Link className={ui.primary} href="/companies">Find a company to review</Link>}>Only you see your name here. Companies and visitors do not.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your reviews" />
    {!isLoading && !isError && !data.length && <Empty>You have not written a review yet.</Empty>}
    {data.map((row) => <section key={row._id} className={ui.card}>
      <div className="flex flex-wrap items-center justify-between gap-2">{row.companyId ? <Link className="font-semibold text-ink underline-offset-2 hover:underline" href={`/company/${row.companyId._id}#reviews`}>{row.companyId.companyName || "Company"}</Link> : <span>Company removed</span>}
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[row.status][1]}`}>{STATUS[row.status][0]}</span></div>
      {row.status === "rejected" && row.moderation?.reason && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-900">Reason: {row.moderation.reason}. You can edit it and send it again.</p>}
      {editing === row._id && row.companyId ? <div className="mt-4"><ReviewForm kind={row.kind} companyId={row.companyId._id} companyName={row.companyId.companyName || "the company"} existing={row} onDone={() => setEditing(null)} /></div> :
        <ReviewCard review={row} when={new Date(row.createdAt).toLocaleDateString()} replyFrom={row.companyId?.companyName}>
          <div className="mt-4 flex gap-2">{row.companyId && <Button variant="outline" type="button" onClick={() => setEditing(row._id)}>Edit</Button>}<Button variant="outline" type="button" disabled={removing} onClick={() => void drop(row)}>Delete</Button></div>
          {row.status === "published" && <p className="mt-2 text-xs text-ink-soft">An edited review is checked again, and a reply from the company is removed.</p>}</ReviewCard>}
    </section>)}
  </div></JobSeekerLayout>;
}
