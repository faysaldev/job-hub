"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, HandCoins } from "lucide-react";
import JobRow from "@/src/components/jobs/JobRow";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel, Rows, textLink } from "@/src/components/public/blocks";
import { NativeSelect } from "@/src/components/ui/native-select";
import type { Match } from "@/src/lib/match";
import { useGetRecommendedJobsQuery, type RecommendedJob } from "@/src/redux/features/matching/matchingApi";
import Pager from "./Pager";
import PreferencesForm from "./PreferencesForm";

/** Only what speaks for the job. What is missing is on the job's own page. */
const reasons = (job: RecommendedJob, { matchedSkills, missingSkills, parts }: Match) => [
  `${matchedSkills.length} of ${matchedSkills.length + missingSkills.length} skills`,
  job.locationType === "remote" ? parts.location !== 0 && "Remote" : job.locationType === "hybrid" ? (parts.location ?? 0) >= 80 && "Hybrid" : parts.location === 100 && job.location && `In ${job.location.split(",")[0]}`,
  parts.experience === 100 && "Your level", parts.salary === 100 && "Pay is above your lowest"].filter((text): text is string => !!text);

export default function RecommendedJobs() {
  const [page, setPage] = useState(1), [sort, setSort] = useState<"" | "newest">("");
  const { data, isLoading, isFetching, isError, refetch } = useGetRecommendedJobsQuery({ page, limit: 10, ...(sort ? { sort } : {}) }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  const total = data?.pagination.total || 0;
  return <WorkspaceShell role="seeker"><div className="flex flex-col gap-6">
    <PageHeader title="Jobs for you">Open jobs that fit your skills, level, place and pay. Jobs you applied to are left out.</PageHeader>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={isLoading || isError ? <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your jobs" />
      : !data?.jobs.length ? <Panel><p className="text-field leading-relaxed text-ink-soft">{data?.needsSkills ? <><Link href="/job-seeker/profile/edit" className={textLink}>Add your skills</Link> to your profile, or fill it in from your resume, to see jobs that fit you.</>
        : <>No open job fits your skills yet. <Link href="/job" className={textLink}>Browse all jobs</Link> or <Link href="/job-seeker/search-alerts" className={textLink}>set a search alert</Link>.</>}</p></Panel>
      : <Panel className={isFetching ? "opacity-70" : ""} title={`${total} ${total === 1 ? "job fits" : "jobs fit"} you`} action={<NativeSelect aria-label="Sort by" className="w-auto" value={sort} onChange={(event) => { setSort(event.target.value as typeof sort); setPage(1); }}><option value="">Best fit first</option><option value="newest">Newest first</option></NativeSelect>}>
        <Rows className="*:py-5.5">{data.jobs.map((job) => <li key={job._id}><JobRow job={job} company={job.company?.companyName || "Company"} logo={job.company?.companyLogo} />
          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-xl bg-brand-50 px-3.5 py-3"><p className="text-field font-bold text-brand-700">{job.match.score}% fit</p>
            {reasons(job, job.match).map((text) => <p key={text} className="flex items-center gap-1.5 text-note text-ink"><Check aria-hidden="true" className="size-4 text-brand" />{text}</p>)}</div></li>)}</Rows>
        <Pager pagination={data.pagination} busy={isFetching} onPage={setPage} /></Panel>}
      side={<><PreferencesForm /><Panel as="div" className="bg-brand-50"><p className="flex gap-3 text-sm leading-relaxed text-ink"><HandCoins aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" /><span>Employers can write to you first with an offer to talk. Turn this off in <Link href="/job-seeker/privacy" className={textLink}>Privacy</Link>.</span></p></Panel></>} />
  </div></WorkspaceShell>;
}
