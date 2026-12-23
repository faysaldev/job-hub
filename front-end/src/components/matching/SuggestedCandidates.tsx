"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSuggestedCandidatesQuery, type SuggestedCandidate } from "@/src/redux/features/matching/matchingApi";
import { useUpdateCandidateEngagementMutation } from "@/src/redux/features/seeker/seekerApi";
import MatchBadge, { MatchSkills } from "./MatchBadge";
import Pager from "./Pager";

const secondary = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#163B5C] hover:bg-slate-50 disabled:opacity-50";
function Candidate({ candidate }: { candidate: SuggestedCandidate }) {
  const [update, { isLoading }] = useUpdateCandidateEngagementMutation();
  const [bookmark, setBookmark] = useState(candidate.bookmark);
  const toggle = async () => {
    try {
      const result = await update({ id: candidate._id, action: bookmark === "none" ? "save" : "remove" }).unwrap();
      setBookmark(result.data.status);
    } catch (error) { toast.error(apiErrorMessage(error, "Could not save this candidate")); }
  };
  const facts = [candidate.userLocation, candidate.experienceLevel?.replace("-", " "), candidate.totalExperience].filter(Boolean).join(" · ");
  return <li className="p-5">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-[#163B5C]">{candidate.name}</p>
      <p className="mt-0.5 text-sm text-slate-600">{candidate.designation || "Headline not added"}</p>{facts && <p className="mt-0.5 text-xs text-slate-500">{facts}</p>}</div>
      <MatchBadge match={candidate.match} /></div>
    <div className="my-4"><MatchSkills match={candidate.match} missingLabel="Not on their profile" /></div>
    <div className="flex flex-wrap gap-2"><Link className={secondary} href={`/candidates/${candidate._id}`}>View profile</Link>
      <button type="button" className={secondary} disabled={isLoading} aria-pressed={bookmark !== "none"} onClick={() => void toggle()}>
        {bookmark === "none" ? "Save candidate" : bookmark === "shortlisted" ? "Shortlisted · remove" : "Saved · remove"}</button></div>
  </li>;
}
export default function SuggestedCandidates({ jobId }: { jobId: string }) {
  const [page, setPage] = useState(1);
  const { data: job } = useGetJobByIdQuery(jobId);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetSuggestedCandidatesQuery({ jobId, page }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  return <RecruiterLayout><div className="mx-auto max-w-4xl space-y-6 pb-12">
    <header><Link href="/recruiter/jobs" className="text-sm font-medium text-[#456882] hover:underline">Back to job postings</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#163B5C]">Suggested candidates{job?.data.title ? ` for ${job.data.title}` : ""}</h1>
      <p className="mt-2 text-sm text-slate-600">People who chose to be found by recruiters and have not applied to this job. The score only compares their public profile with your job; read the profile before you decide.</p></header>
    <section aria-label="Suggested candidates" className={`overflow-hidden rounded-xl border border-[#d9e3ea] bg-white ${isFetching && !isLoading ? "opacity-70" : ""}`}>
      {isLoading && <div className="m-5 h-40 animate-pulse rounded-lg bg-slate-100" aria-label="Loading candidates" />}
      {isError && <p role="alert" className="p-5 text-sm text-red-700">{apiErrorMessage(error, "Could not load candidates.")} <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></p>}
      {data?.needsSkills && <p className="p-10 text-center text-sm text-slate-600"><Link className="font-semibold text-[#163B5C] underline" href={`/recruiter/jobs/${jobId}/edit`}>Add skills to this job</Link> to see matching candidates.</p>}
      {data && !data.needsSkills && !data.candidates.length && <p className="p-10 text-center text-sm text-slate-600">No matching candidates yet. New people appear here as they join or update their profile.</p>}
      {!!data?.candidates.length && <ul className="divide-y divide-slate-100">{data.candidates.map((candidate) => <Candidate key={candidate._id} candidate={candidate} />)}</ul>}
      {!!data?.plan?.hidden && <p className="border-t border-slate-100 bg-slate-50 p-5 text-sm text-slate-700">Your plan shows the {data.plan.limit} best matches. {data.plan.hidden} more {data.plan.hidden === 1 ? "person matches" : "people match"} this job. <Link href="/recruiter/billing" className="font-semibold text-[#163B5C] underline">See plans</Link></p>}
      <Pager pagination={data?.pagination} busy={isFetching} onPage={setPage} />
    </section>
  </div></RecruiterLayout>;
}
