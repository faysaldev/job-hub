"use client";
import Link from "next/link";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { RecommendedJob } from "@/src/redux/features/matching/matchingApi";
import MatchBadge, { MatchSkills } from "./MatchBadge";

export default function RecommendedJobsList({ jobs, compact = false }: { jobs: RecommendedJob[]; compact?: boolean }) {
  return <ul className="divide-y divide-slate-100">{jobs.map((job) => <li key={job._id} className={compact ? "py-3" : "p-5"}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0">
      <Link href={`/job/${job._id}`} className="font-semibold text-[#163B5C] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">{job.title}</Link>
      <p className="mt-0.5 text-sm text-slate-600">{[job.company?.companyName, job.locationType === "remote" ? "Remote" : job.location].filter(Boolean).join(" · ")}</p>
    </div><MatchBadge match={job.match} /></div>
    {!compact && <><p className="mt-1 mb-4 text-sm text-slate-600">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}
      {job.type && <span className="capitalize"> · {job.type.replace("-", " ")}</span>}</p><MatchSkills match={job.match} /></>}
  </li>)}</ul>;
}
