"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, CircleSlash, Copy, ExternalLink, Megaphone, MoreVertical, Pencil, Plus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import PromoteDialog from "@/src/components/billing/PromoteDialog";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge, type BadgeVariant } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { dayMonth } from "@/src/lib/dates";
import { daysLeft, jobWord } from "@/src/lib/jobPresentation";
import { counted } from "@/src/lib/stages";
import { useCopyJobMutation, useDeleteJobMutation, useGetWorkspaceJobsQuery, useUpdateJobMutation, type WorkspaceJob } from "@/src/redux/features/jobs/jobsApi";
import type { Job } from "@/src/types";

const FILTERS = [["all", "All"], ["published", "Online"], ["draft", "Draft"], ["scheduled", "Planned"], ["closed", "Closed"]] as const;
type State = "online" | "soon" | "planned" | "draft" | "closed";
const LOOKS: Record<State, [string, BadgeVariant]> = { online: ["Online", "success"], soon: ["Closes soon", "warning"], planned: ["Planned", "brand"], draft: ["Draft", "secondary"], closed: ["Closed", "secondary"] };
const stateOf = (job: WorkspaceJob): State => {
  if (job.status === "draft") return "draft";
  if (job.status === "scheduled") return "planned";
  const days = daysLeft(job.applicationDeadline);
  return job.status === "closed" || job.expired || !job.isActive ? "closed" : days !== null && days < 7 ? "soon" : "online";
};
const place = (job: WorkspaceJob) => job.locationType === "remote" ? "Remote" : [job.location, jobWord(job.locationType).toLowerCase()].filter(Boolean).join(", ") || "No place yet";

export default function JobsWorkspace() { return <RecruiterLayout><Listings /></RecruiterLayout>; }
function Listings() {
  const router = useRouter(), asked = useSearchParams().get("status"), filter = FILTERS.some(([value]) => value === asked) ? asked! : "all";
  const [page, setPage] = useState(1), [text, setText] = useState(""), q = useDebouncedValue(text.trim(), 300), [promoting, setPromoting] = useState<string | true | null>(null);
  const { data, isLoading, isFetching, isError, refetch } = useGetWorkspaceJobsQuery({ ...(filter !== "all" ? { status: filter } : {}), ...(q ? { q } : {}), page }, { refetchOnMountOrArgChange: true });
  const { data: online } = useGetWorkspaceJobsQuery({ status: "published", limit: 50 }, { skip: !promoting });
  const [update, { isLoading: updating }] = useUpdateJobMutation(), [remove, { isLoading: removing }] = useDeleteJobMutation(), [copy, { isLoading: copying }] = useCopyJobMutation();
  const jobs = data?.data.jobs || [], overview = data?.data.overview, counts = data?.data.counts || {}, all = Object.values(counts).reduce((sum, count) => sum + (count || 0), 0), busy = updating || removing || copying;
  const attempt = async (work: () => Promise<unknown>, done: string, failed: string) => { try { await work(); toast.success(done); return true; } catch (error: unknown) { toast.error(apiErrorMessage(error, failed)); return false; } };
  const change = async (job: WorkspaceJob, status: "closed" | "published") => {
    if (status === "closed" && !await confirmAction({ title: "Close this job?", description: "Nobody can apply while it is closed. You keep every application, and you can open the job again later.", confirmLabel: "Close job" })) return;
    await attempt(() => update({ jobId: job._id, body: { status } as Partial<Job> }).unwrap(), status === "closed" ? "Job closed. Its applications are kept." : "The job is online again.", "The job was not changed");
  };
  const archive = async (job: WorkspaceJob) => {
    if (!await confirmAction({ title: "Archive this job?", description: "It disappears from search and from this list. Applications and their history are kept.", confirmLabel: "Archive job", danger: true })) return;
    if (await attempt(() => remove(job._id).unwrap(), "Job archived. Its applications are kept.", "The job was not archived") && jobs.length === 1 && page > 1) setPage(page - 1);
  };
  const copyOne = async (job: WorkspaceJob) => {
    try { const { data: draft } = await copy(job._id).unwrap(); toast.success("Copied as a draft. Choose a new last day."); router.push(`/recruiter/jobs/${draft._id}/edit`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The job was not copied")); }
  };
  const main = (job: WorkspaceJob, state: State) => state === "draft" ? <Button asChild variant="outline"><Link href={`/recruiter/jobs/${job._id}/edit`}>Go on writing</Link></Button>
    : state === "closed" ? <Button variant="outline" disabled={busy} onClick={() => void copyOne(job)}>Copy</Button> : <Button asChild variant="outline"><Link href={`/recruiter/jobs/${job._id}/candidates`}>Find people</Link></Button>;
  const promoted = (job: WorkspaceJob) => !!job.sponsoredUntil && Date.parse(job.sponsoredUntil) > Date.now();
  const free = (online?.data.jobs || []).filter((job) => stateOf(job) !== "closed" && !promoted(job));
  return <div className="flex flex-col gap-6">
    <PageHeader title="Job listings" action={<Button asChild><Link href="/recruiter/create-job"><Plus />Post a job</Link></Button>} />
    {!!overview?.overLimit && <Notice tone="warning">Your plan allows {counted(overview.quotaLimit, "open job")} and you have {overview.quotaUsed}. Your jobs stay online, but you can only add one after closing others or <Link className="font-bold underline" href="/recruiter/billing">changing your plan</Link>.</Notice>}
    <div className="flex flex-wrap items-center justify-between gap-4">
      <Tabs value={filter} onValueChange={(value) => { setPage(1); router.replace(value === "all" ? "/recruiter/jobs" : `/recruiter/jobs?status=${value}`, { scroll: false }); }}><TabsList aria-label="Which jobs">{FILTERS.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}{data ? ` ${value === "all" ? all : counts[value] || 0}` : ""}</TabsTrigger>)}</TabsList></Tabs>
      <div className="relative w-full sm:w-60.5"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-soft" /><Input type="search" aria-label="Find a job" placeholder="Find a job" maxLength={100} value={text} onChange={(event) => { setText(event.target.value); setPage(1); }} className="pl-10.5" /></div>
    </div>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your jobs" />
    {data && (jobs.length ? <Table label="Job listings" className={`min-w-245 ${isFetching ? "opacity-70" : ""}`}>
      <thead><tr><TableHead className="w-[31%]">Job</TableHead><TableHead className="w-[12%]">Status</TableHead><TableHead className="w-[12%] text-right">Applicants</TableHead><TableHead className="w-[9%] text-right">Views</TableHead><TableHead className="w-[14%]">Last day</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></tr></thead>
      <tbody>{jobs.map((job) => { const state = stateOf(job), [word, look] = LOOKS[state], shown = state !== "draft" && state !== "planned"; return <TableRow key={job._id}>
        <TableCell><Link href={shown ? `/recruiter/applicants?job=${job._id}` : `/recruiter/jobs/${job._id}/edit`} className="text-field leading-snug font-bold wrap-break-word text-ink hover:text-brand">{job.title}</Link><p className="text-note text-ink-soft">{place(job)}{job.hasDraftChanges && ", changes not online yet"}{promoted(job) && `, promoted until ${dayMonth(job.sponsoredUntil!)}`}</p></TableCell>
        <TableCell><Badge variant={look}>{word}</Badge></TableCell><TableCell className="text-right tabular-nums">{shown && job.applicants.toLocaleString("en-US")}</TableCell><TableCell className="text-right tabular-nums">{shown && (job.viewCount ?? 0).toLocaleString("en-US")}</TableCell>
        <TableCell>{state === "planned" && job.publishAt ? `Opens ${dayMonth(job.publishAt)}` : job.applicationDeadline ? dayMonth(job.applicationDeadline) : "Not set"}</TableCell>
        <TableCell><div className="flex gap-2">{main(job, state)}
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label={`More for ${job.title}`} disabled={busy}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {state !== "draft" && <DropdownMenuItem asChild><Link href={`/recruiter/jobs/${job._id}/edit`}><Pencil />Change</Link></DropdownMenuItem>}
            {(state === "online" || state === "soon") && <><DropdownMenuItem asChild><Link href={`/job/${job._id}`}><ExternalLink />See the public page</Link></DropdownMenuItem>{!promoted(job) && <DropdownMenuItem onSelect={() => setPromoting(job._id)}><Megaphone />Promote</DropdownMenuItem>}</>}
            {state !== "closed" && state !== "draft" && <DropdownMenuItem onSelect={() => void copyOne(job)}><Copy />Copy</DropdownMenuItem>}
            {(state === "online" || state === "soon") && <DropdownMenuItem onSelect={() => void change(job, "closed")}><CircleSlash />Close</DropdownMenuItem>}
            {job.status === "closed" && !job.expired && <DropdownMenuItem onSelect={() => void change(job, "published")}><RotateCcw />Open again</DropdownMenuItem>}
            <DropdownMenuItem variant="destructive" onSelect={() => void archive(job)}><Archive />Archive</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></TableCell></TableRow>; })}</tbody></Table>
      : <div className="rounded-2xl border border-line bg-white p-6 text-field text-ink-soft shadow-sm">{q ? `No job here is called "${q}".` : filter === "all" ? "You have not posted a job yet." : "No jobs in this group."}</div>)}
    <Pager bare pagination={data?.data.pagination} busy={isFetching} onPage={setPage} />
    {!!counts.published && <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:p-6"><div className="flex min-w-0 flex-[1_1_300px] items-center gap-3.5"><Megaphone aria-hidden="true" strokeWidth={1.8} className="size-6.5 shrink-0 text-brand" /><div className="min-w-0"><h2 className="text-base leading-normal font-bold text-ink">Show a job at the top of the list</h2>
      <p className="text-note text-ink-soft">{overview?.creditBalance ? `You have ${counted(overview.creditBalance, "free week")}. After that you see the price before you pay.` : "You see the price before you pay."}</p></div></div><Button variant="outline" onClick={() => setPromoting(true)}>Promote a job</Button></section>}
    {promoting && online && (free.length ? <PromoteDialog jobs={free} jobId={promoting === true ? undefined : promoting} credits={overview?.creditBalance || 0} onClose={() => setPromoting(null)} /> : <NothingToPromote onClose={() => setPromoting(null)} />)}
  </div>;
}
/** Every online job already stands at the top. */
function NothingToPromote({ onClose }: { onClose: () => void }) {
  return <Notice><span className="flex flex-wrap items-center gap-3">All your online jobs are promoted already.<button type="button" className="cursor-pointer font-bold underline" onClick={onClose}>Close</button></span></Notice>;
}
