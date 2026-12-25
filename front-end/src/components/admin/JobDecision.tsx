"use client";
import Link from "next/link";
import { Flag } from "lucide-react";
import { DecisionDialog } from "@/src/components/admin/parts";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { Who, textLink } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Notice } from "@/src/components/ui/notice";
import { WRONG, decisionsFor } from "@/src/lib/adminRecords";
import { pastDay } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useJobFactsQuery } from "@/src/redux/features/operations/operationsApi";

/** A job with what was reported about it: take it offline, leave it, or put it back. */
export default function JobDecision({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: job, isError } = useJobFactsQuery(id, { refetchOnMountOrArgChange: true });
  if (!job) return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-170 sm:p-7"><DialogTitle className="pr-12">{isError ? "This job could not be opened" : "Opening the job"}</DialogTitle>{isError ? <p className="text-field text-ink-soft">It may have been deleted. Close this window and refresh the list.</p> : <Skeleton className="h-60" />}</DialogContent></Dialog>;
  const { company, author } = job, name = company?.name || author?.name || "A recruiter", online = ["online", "reported", "promoted"].includes(job.state);
  return <DecisionDialog kind="jobs" id={id} title={job.title} options={decisionsFor("jobs", { _id: id, state: job.state, moderation: job.moderation })} done={{ blocked: "The job is blocked", restored: "The job is back", left: "The job stays online" }} onClose={onClose}>
    <div className="flex flex-wrap items-center justify-between gap-3"><Who picture={company ? <CompanyLogo name={name} src={company.logo} className="size-11.5" /> : <Avatar name={name} src={author?.image} className="size-11.5" />} name={name} note={`Posted ${pastDay(job.postedAt)}, ${company?.verified ? "a checked company" : company ? "not a checked company" : "without a company page"}`} />
      {online && <Link href={`/job/${id}`} target="_blank" className={`text-sm ${textLink}`}>Read the whole post</Link>}</div>
    {job.moderation?.status === "blocked" && job.moderation.reason && <Notice tone="warning">Blocked: {job.moderation.reason}</Notice>}
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-gray-50 p-4.5"><p className="text-field text-ink wrap-break-word">{job.description ? `"${job.description.length > 320 ? `${job.description.slice(0, 320).trim()}…` : job.description}"` : "This job has no description."}</p>
      {job.reports > 0 && <div className="flex flex-wrap gap-1.5"><Badge variant="destructive"><Flag />{counted(job.reports, "report")}</Badge>{job.categories.map((one) => <Badge key={one} variant="destructive">{WRONG[one]}</Badge>)}</div>}</div></DecisionDialog>;
}
