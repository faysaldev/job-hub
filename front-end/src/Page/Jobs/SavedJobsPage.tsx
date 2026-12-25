"use client";
import Link from "next/link";
import { BriefcaseBusiness, CircleDollarSign, Heart, MapPin, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { formatJobSalary, hasValidSalary, jobWord } from "@/src/lib/jobPresentation";
import { useDeleteSavedJobMutation, useGetUserSavedJobsQuery, useSaveJobMutation } from "@/src/redux/features/savedJobs/savedJobsApi";

export default function SavedJobsPage() { return <JobSeekerLayout><SavedJobs /></JobSeekerLayout>; }
function SavedJobs() {
  const { data, isLoading, isError, refetch } = useGetUserSavedJobsQuery();
  const [remove, { isLoading: removing }] = useDeleteSavedJobMutation();
  const [save] = useSaveJobMutation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = (((data as any)?.data || []) as any[]).filter((row) => row.jobId);
  const removeJob = async (jobId: string) => {
    try {
      await remove(jobId).unwrap();
      toast.success("Removed from your saved jobs", { duration: 10_000, action: { label: "Undo", onClick: () => {
        save({ jobId }).unwrap().then(() => toast.success("Job saved again"), (error: unknown) => toast.error(apiErrorMessage(error, "The job could not be saved again")));
      } } });
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The job was not removed. Please try again.")); }
  };
  return (
    <div className="space-y-6">
      <PageHeader kicker="Find work" title="Saved jobs" action={<Button asChild><Link href="/job"><Search />Find jobs</Link></Button>}>{rows.length ? `${rows.length} saved. Apply before they close.` : "The jobs you want to come back to."}</PageHeader>
      <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your saved jobs" />
      {!isLoading && !isError && !rows.length && <EmptyState icon={<Heart size={22} aria-hidden="true" />} title="No saved jobs yet" description="Use the heart on a job to keep it here." actionLabel="Find jobs" actionHref="/job" />}
      <ul className="grid gap-4 xl:grid-cols-2">{rows.map((row) => { const job = row.jobId, company = job.company?.companyName || "Company"; return (
        <li key={row._id} className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4"><CompanyLogo name={company} src={job.company?.companyLogo} className="size-12" />
            <div className="min-w-0 flex-1"><h2 className="font-semibold text-ink"><Link href={`/job/${job._id}`} className="hover:underline">{job.title}</Link></h2><p className="text-sm text-ink-soft">{company}</p></div>
            <Button variant="ghost" size="icon" disabled={removing} aria-label={`Remove ${job.title} from saved jobs`} onClick={() => void removeJob(job._id)}><Trash2 /></Button></div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">{job.location && <Fact icon={MapPin}>{job.location}</Fact>}{job.type && <Fact icon={BriefcaseBusiness}>{jobWord(job.type)}</Fact>}
            {hasValidSalary(job.salaryMin, job.salaryMax) && <Fact icon={CircleDollarSign}>{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</Fact>}</ul>
          {job.skills?.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5">{job.skills.slice(0, 5).map((skill: string) => <li key={skill}><Badge variant="secondary">{skill}</Badge></li>)}</ul>}
          <div className="mt-auto flex items-center justify-between gap-3 pt-5"><span className="text-xs text-ink-soft">Saved {new Date(row.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><Button asChild variant="outline" size="sm"><Link href={`/job/${job._id}`}>View job</Link></Button></div>
        </li>); })}</ul>
    </div>
  );
}
