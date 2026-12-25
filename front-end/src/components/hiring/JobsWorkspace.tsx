"use client";
import { Notice } from "@/src/components/ui/notice";
import { Archive, CircleSlash, MoreVertical, Plus, RotateCcw } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { ui, PageHeader } from "@/src/components/layout/workspaceUi";
import { useState } from "react";
import Link from "next/link";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { useGetWorkspaceJobsQuery, useCreateJobMutation, useUpdateJobMutation, useDeleteJobMutation } from "@/src/redux/features/jobs/jobsApi";
import { toast } from "sonner";
import type { Job } from "@/src/types";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import SponsorJobButton from "@/src/components/billing/SponsorJobButton";
import { confirmAction } from "@/src/lib/confirm";

const primary = ui.primary;
const secondary = ui.secondary;

export default function JobsWorkspace() {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [draftTitle, setDraftTitle] = useState("");
  const { data, isLoading, isFetching, isError, refetch } = useGetWorkspaceJobsQuery({
    ...(filter !== "all" ? { status: filter } : {}), page,
  });
  const [create, { isLoading: creating }] = useCreateJobMutation();
  const [update, { isLoading: updating }] = useUpdateJobMutation();
  const [remove, { isLoading: removing }] = useDeleteJobMutation();
  const jobs = data?.data.jobs || [];
  const overview = data?.data.overview;
  const pagination = data?.data.pagination;

  const newDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draftTitle.trim()) return;
    try {
      await create({ title: draftTitle.trim(), status: "draft" } as Partial<Job>).unwrap();
      setDraftTitle(""); setFilter("all"); setPage(1);
      toast.success("Draft created — complete its details before publishing");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to create draft")); }
  };
  const change = async (id: string, status: string) => {
    if (status === "closed" && !await confirmAction({ title: "Close this job?", description: "Nobody can apply while it is closed. You keep every application, and you can reopen the job later.", confirmLabel: "Close job" })) return;
    try {
      await update({ jobId: id, body: { status } as Partial<Job> }).unwrap();
      toast.success(status === "closed" ? "Job closed — applications retained" : "Job reopened and available for applications");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to change job status")); }
  };
  const archive = async (id: string) => {
    if (!await confirmAction({ title: "Archive this job?", description: "It disappears from search and from this list. Applications and their history are kept.", confirmLabel: "Archive job", danger: true })) return;
    try {
      await remove(id).unwrap();
      toast.success("Job archived. Its applications are kept.");
      if (jobs.length === 1 && page > 1) setPage(page - 1);
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to archive job")); }
  };
  return <RecruiterLayout><div className="space-y-6 pb-12">
    <PageHeader kicker="Hiring" title="Job listings" action={<Button asChild><Link href="/recruiter/create-job"><Plus />Post a job</Link></Button>}>Draft, schedule, publish or close jobs. Applications are always kept.</PageHeader>
    {overview && <section aria-label="Job posting overview" className="grid gap-3 sm:grid-cols-3">
      {[{ label: "Open for applications", value: overview.openJobs, detail: "Published and not past the last day" },
        { label: "Published total", value: overview.publishedJobs, detail: "With those past the last day" },
        { label: "Used from your plan", value: `${overview.quotaUsed} / ${overview.quotaLimit}`, detail: `${overview.scheduledJobs} scheduled` }].map(item =>
        <div key={item.label} className="rounded-2xl border border-line bg-white shadow-sm p-4">
          <p className="text-xs text-ink-soft">{item.label}</p><p className="mt-1 text-2xl font-semibold text-ink">{item.value}</p><p className="text-xs text-ink-soft">{item.detail}</p>
        </div>)}
    </section>}
    {overview?.overLimit ? <Notice tone="warning">
      Your current plan is over capacity by {overview.overLimit} listing{overview.overLimit === 1 ? "" : "s"}. Existing jobs are preserved, but additional publishing requires available capacity or a <Link className="font-semibold underline" href="/recruiter/billing">plan upgrade</Link>.
    </Notice> : null}
    <form className="rounded-2xl border border-line bg-white shadow-sm p-5" onSubmit={newDraft}>
      <h2 className="mb-3 font-semibold text-ink">Start with a draft</h2>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-sm"><span className="sr-only">Draft job title</span>
          <Input className="min-h-11" value={draftTitle} onChange={e => setDraftTitle(e.target.value)} maxLength={140} minLength={1} required placeholder="e.g. Full-stack developer"/>
        </label><button className={primary} disabled={creating}>{creating ? "Saving…" : "Save draft"}</button>
      </div>
    </form>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <h2 className="font-semibold text-ink">All jobs</h2>
        <label className="text-xs text-ink-soft">Status <NativeSelect className="mt-1.5 ml-2" value={filter} onChange={event => { setFilter(event.target.value); setPage(1); }}>
          <option value="all">All</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="published">Published</option><option value="closed">Closed</option>
        </NativeSelect></label>
      </div>
      {isLoading && <div className="m-5 h-28 jh-skeleton rounded-2xl" aria-label="Loading jobs"/>}
      {isError && <div role="alert" className="p-5 text-sm text-red-700">Unable to load job listings. <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></div>}
      {!isLoading && !isError && <div className={`overflow-x-auto ${isFetching ? "opacity-70" : ""}`}>
        <table className="w-full min-w-240 text-left text-sm">
          <thead className="bg-canvas text-xs text-ink-soft"><tr>
            <th className="px-5 py-3">Job</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Publication</th><th className="px-5 py-3">Deadline</th><th className="px-5 py-3">Views</th><th className="px-5 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody>{jobs.map(job => <tr key={job._id} className="border-t border-line">
            <td className="px-5 py-4"><p className="font-semibold text-ink">{job.title}</p>
              <p className="text-xs text-ink-soft">{job.location || "Location not added"}
                {job.hasDraftChanges ? " · Private draft changes saved" : ""}
                {job.sponsoredUntil && new Date(job.sponsoredUntil).getTime() > Date.now() ? ` · Sponsored until ${new Date(job.sponsoredUntil).toLocaleDateString()}` : ""}
              </p></td>
            <td className="px-5 py-4"><Badge variant={job.expired || job.status === "closed" ? "secondary" : job.status === "published" ? "success" : "brand"} className="capitalize">{job.expired ? "Expired" : job.status || (job.isActive ? "published" : "closed")}</Badge></td>
            <td className="px-5 py-4 text-ink-soft">{job.publishAt ? new Date(job.publishAt).toLocaleString() : "—"}</td>
            <td className="px-5 py-4 text-ink-soft">{job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : "—"}</td>
            <td className="px-5 py-4 text-ink-soft">{(job.viewCount ?? 0).toLocaleString()}</td>
            <td className="px-5 py-4 text-right"><div className="flex justify-end gap-2">
              {job.status === "published" && !job.expired && <Link className={secondary} href={`/recruiter/jobs/${job._id}/candidates`}>Find candidates</Link>}
              <Link className={secondary} href={`/recruiter/jobs/${job._id}/edit`}>{job.hasDraftChanges ? "Review draft" : "Edit"}</Link>
              {job.status === "published" && !job.expired && <SponsorJobButton jobId={job._id} active={!job.sponsoredUntil || new Date(job.sponsoredUntil).getTime() < Date.now()}/>}
              <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`More actions for ${job.title}`} disabled={updating || removing}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                {(job.status === "published" || (!job.status && job.isActive)) ? <DropdownMenuItem onSelect={() => void change(job._id, "closed")}><CircleSlash />Close</DropdownMenuItem> :
                  job.status === "closed" && <DropdownMenuItem onSelect={() => void change(job._id, "published")}><RotateCcw />Open again</DropdownMenuItem>}
                <DropdownMenuItem variant="destructive" onSelect={() => void archive(job._id)}><Archive />Archive</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
            </div></td>
          </tr>)}</tbody>
        </table>
        {!jobs.length && <p className="px-5 py-10 text-center text-sm text-ink-soft">No jobs in this status. Create a draft or publish your first role.</p>}
      </div>}
      {pagination && pagination.totalPages > 1 && <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-soft">
        <span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} listings</span><div className="flex gap-2">
          <Button variant="outline" type="button" disabled={page <= 1 || isFetching} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <Button variant="outline" type="button" disabled={page >= pagination.totalPages || isFetching} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      </div>}
    </section>
  </div></RecruiterLayout>;
}
