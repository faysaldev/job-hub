"use client";
import { jobPay } from "@/src/lib/jobPresentation";
import { useState } from "react";
import Link from "next/link";
import { Heart, Hourglass, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import JobRow, { type RowJob } from "@/src/components/jobs/JobRow";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Rows, Who } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { dayMonth } from "@/src/lib/dates";
import { closingText, daysLeft } from "@/src/lib/jobPresentation";
import { searchPath } from "@/src/lib/jobSearch";
import { useGetAppliedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { useDeleteSavedJobMutation, useGetUserSavedJobsQuery, useSaveJobMutation } from "@/src/redux/features/savedJobs/savedJobsApi";

interface Saved { _id: string; jobId: RowJob & { applicationDeadline?: string; status?: string; isActive?: boolean; category?: string; updatedAt?: string; company?: { companyName?: string; companyLogo?: string } | null } }
const VIEWS = { all: "All", open: "Still open", closed: "Closed" };
type View = keyof typeof VIEWS;
const isOpen = ({ jobId: job }: Saved) => (!job.status || job.status === "published") && job.isActive !== false && (daysLeft(job.applicationDeadline) ?? 0) >= 0;

export default function SavedJobsPage() { return <JobSeekerLayout><SavedJobs /></JobSeekerLayout>; }
function SavedJobs() {
  const { data, isLoading, isError, refetch } = useGetUserSavedJobsQuery(), { data: applied } = useGetAppliedJobIdsQuery();
  const [remove, { isLoading: removing }] = useDeleteSavedJobMutation(), [save] = useSaveJobMutation(), [view, setView] = useState<View>("all");
  const closes = ({ jobId }: Saved) => Date.parse(jobId.applicationDeadline || "") || Infinity;
  const rows = ((data as unknown as { data?: Saved[] })?.data || []).filter((row) => row.jobId).sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || (isOpen(a) ? closes(a) - closes(b) : closes(b) - closes(a)));
  const inView = (row: Saved, name: View) => name === "all" || isOpen(row) === (name === "open"), shown = rows.filter((row) => inView(row, view));
  const removeJob = async (jobId: string) => {
    try {
      await remove(jobId).unwrap();
      toast.success("Removed from your saved jobs", { duration: 10_000, action: { label: "Undo", onClick: () => {
        save({ jobId }).unwrap().then(() => toast.success("Job saved again"), (error: unknown) => toast.error(apiErrorMessage(error, "The job could not be saved again")));
      } } });
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The job was not removed. Please try again.")); }
  };
  const trash = (job: Saved["jobId"]) => <Button variant="outline" size="icon" disabled={removing} aria-label={`Remove ${job.title} from saved jobs`} onClick={() => void removeJob(job._id)}><Trash2 /></Button>;
  const row = (item: Saved) => {
    const job = item.jobId, company = job.company?.companyName || "Company", days = daysLeft(job.applicationDeadline), past = days !== null && days < 0;
    if (!isOpen(item)) return <div className="flex flex-wrap items-center justify-between gap-3"><Who className="flex-[1_1_260px]" picture={<CompanyLogo name={company} src={job.company?.companyLogo} className="size-13" />} name={<Link href={`/job/${job._id}`} className="hover:text-brand">{job.title}</Link>}
      note={past ? `${company} closed this job on ${dayMonth(job.applicationDeadline!)}` : `${company} closed this job`} /><div className="flex flex-wrap items-center gap-2"><Button asChild variant="outline"><Link href={searchPath({ category: job.category })}>Similar jobs</Link></Button>{trash(job)}</div></div>;
    return <JobRow job={job} company={company} logo={job.company?.companyLogo} side={<div className="flex flex-col items-start gap-2 max-sm:w-full"><p className="text-field font-bold text-ink">{jobPay(job) || "Pay not given"}</p><div className="flex flex-wrap items-center gap-2">
      {days !== null && <Badge variant={days < 7 ? "warning" : "secondary"}><Hourglass />{closingText(days)}</Badge>}
      {applied?.includes(job._id) ? <Button asChild variant="outline"><Link href="/job-seeker/applications">You applied</Link></Button> : <Button asChild><Link href={`/job/${job._id}`} aria-label={`Apply for ${job.title} at ${company}`}>Apply</Link></Button>}{trash(job)}</div></div>} />;
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title="Saved jobs" action={<Button asChild><Link href="/job"><Search />Find jobs</Link></Button>}>Jobs you want to come back to. The ones that close first are on top.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your saved jobs" />
    {!isLoading && !isError && !rows.length && <EmptyState icon={<Heart size={22} aria-hidden="true" />} title="No saved jobs yet" description="Use the heart on a job to keep it here." actionLabel="Find jobs" actionHref="/job" />}
    {rows.length > 0 && <><Tabs value={view} onValueChange={(value) => setView(value as View)}><TabsList aria-label="Which saved jobs to show">{(Object.keys(VIEWS) as View[]).map((name) => <TabsTrigger key={name} value={name}>{VIEWS[name]} {rows.filter((item) => inView(item, name)).length}</TabsTrigger>)}</TabsList></Tabs>
      <Panel>{shown.length ? <Rows label="Saved jobs" className="*:py-5.5">{shown.map((item) => <li key={item._id}>{row(item)}</li>)}</Rows> : <p className="text-field text-ink-soft">{view === "open" ? "All of your saved jobs have closed." : "None of your saved jobs has closed."}</p>}</Panel></>}
  </div>;
}
