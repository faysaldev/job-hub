"use client";
import { useState } from "react";
import Link from "next/link";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { useGetRecommendedJobsQuery } from "@/src/redux/features/matching/matchingApi";
import Pager from "./Pager";
import PreferencesForm from "./PreferencesForm";
import RecommendedJobsList from "./RecommendedJobsList";

const link = "font-semibold text-[#163B5C] underline underline-offset-4";
export default function RecommendedJobs() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetRecommendedJobsQuery({ page, limit: 10 }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  return <WorkspaceShell role="seeker"><div className="mx-auto max-w-6xl space-y-6 pb-12">
    <header><h1 className="text-3xl font-semibold tracking-tight text-[#163B5C]">Jobs for you</h1>
      <p className="mt-2 text-sm text-slate-600">Open jobs that fit your skills, experience, location and expected pay. Jobs you already applied to are left out.</p></header>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section aria-label="Recommended jobs" className={`self-start overflow-hidden rounded-xl border border-[#d9e3ea] bg-white ${isFetching && !isLoading ? "opacity-70" : ""}`}>
        {isLoading && <div className="m-5 h-40 animate-pulse rounded-lg bg-slate-100" aria-label="Loading jobs" />}
        {isError && <p role="alert" className="p-5 text-sm text-red-700">Could not load your jobs. <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></p>}
        {data?.needsSkills && <p className="p-10 text-center text-sm text-slate-600"><Link href="/job-seeker/profile" className={link}>Add your skills</Link> to your profile, or fill it from your resume, to see jobs that fit you.</p>}
        {data && !data.needsSkills && !data.jobs.length && <p className="p-10 text-center text-sm text-slate-600">No open job fits your skills yet. <Link href="/job" className={link}>Browse all jobs</Link> or <Link href="/job-seeker/search-alerts" className={link}>set a search alert</Link>.</p>}
        {!!data?.jobs.length && <RecommendedJobsList jobs={data.jobs} />}
        <Pager pagination={data?.pagination} busy={isFetching} onPage={setPage} />
      </section>
      <PreferencesForm />
    </div>
  </div></WorkspaceShell>;
}
