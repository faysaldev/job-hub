"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Rows, Who } from "@/src/components/public/blocks";
import type { PickedCompany } from "@/src/components/common/CompanyPicker";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { pastDay } from "@/src/lib/dates";
import { useGetSingleCompanyQuery } from "@/src/redux/features/company/companyApi";
import { useDeleteReviewMutation, useGetMyReviewsQuery, type MyReview, type ReviewKind } from "@/src/redux/features/reviews/reviewsApi";
import ReviewCard from "./ReviewCard";
import WriteReview from "./ReviewForm";

const STATUS = { pending: ["Being checked", "warning"], published: ["Public", "success"], rejected: ["Not published", "destructive"] } as const;
export default function MyReviews() { return <JobSeekerLayout><Reviews /></JobSeekerLayout>; }
function Reviews() {
  const { data = [], isLoading, isError, refetch } = useGetMyReviewsQuery(), [remove, { isLoading: removing }] = useDeleteReviewMutation();
  const [writing, setWriting] = useState<{ company?: PickedCompany; kind?: ReviewKind } | null>(null);
  // An interview that is over links here with its company.
  const params = useSearchParams(), router = useRouter(), asked = params.get("write"), { data: found } = useGetSingleCompanyQuery(asked || "", { skip: !asked }), wanted = asked && found?.data?._id === asked ? found.data : undefined;
  const open = writing || (wanted ? { company: wanted, kind: params.get("kind") === "interview" ? "interview" as const : "review" as const } : null);
  const close = () => { setWriting(null); if (asked) router.replace("/job-seeker/reviews", { scroll: false }); };
  const drop = async (row: MyReview) => {
    if (!await confirmAction({ title: "Delete this review?", description: "This cannot be undone.", confirmLabel: "Delete review", danger: true })) return;
    try { await remove(row._id).unwrap(); toast.success("Review deleted"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The review was not deleted. Please try again.")); }
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title="My reviews" action={<Button onClick={() => setWriting({})}><Pencil />Write a review</Button>}>Only you see your name here. Companies and visitors do not.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your reviews" />
    {!isLoading && !isError && !data.length && <Panel><p className="text-field text-ink-soft">You have not written a review yet. Tell others how it was to work somewhere, or how an interview went.</p></Panel>}
    {data.length > 0 && <Panel><Rows className="*:py-5.5 *:first:pt-0 *:last:pb-0">{data.map((row) => { const name = row.companyId?.companyName || "Company", [label, tone] = STATUS[row.status]; return <li key={row._id} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3"><Who picture={<CompanyLogo name={name} src={row.companyId?.companyLogo} className="size-11.5" />} name={row.companyId ? <Link href={`/company/${row.companyId._id}#reviews`} className="hover:text-brand">{name}</Link> : "This company was removed"}
        note={`${row.kind === "interview" ? `Interview for ${row.role}` : row.employment === "current" ? "You work here now" : "You worked here"}, sent ${pastDay(row.createdAt)}`} /><Badge variant={tone}>{label}</Badge></div>
      {row.status === "rejected" && <Notice tone="warning">{row.moderation?.reason ? `${row.moderation.reason.replace(/\.$/, "")}. ` : ""}{row.moderation?.closed ? "It was closed and cannot be sent again." : "You can change it and send it again."}</Notice>}
      <ReviewCard own review={row} when="" replyFrom={row.companyId?.companyName} />
      <div className="flex flex-wrap gap-2">{row.companyId && !row.moderation?.closed && <Button variant="outline" aria-label={`Edit your text about ${name}`} onClick={() => setWriting({ company: row.companyId!, kind: row.kind })}>Edit</Button>}<Button variant="danger" disabled={removing} aria-label={`Delete your text about ${name}`} onClick={() => void drop(row)}>Delete</Button></div></li>; })}</Rows></Panel>}
    {open && <WriteReview company={open.company} kind={open.kind} onClose={close} />}
  </div>;
}
