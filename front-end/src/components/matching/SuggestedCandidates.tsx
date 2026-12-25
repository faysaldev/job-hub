"use client";
import { Button } from "@/src/components/ui/button";
import { ui, PageHeader } from "@/src/components/layout/workspaceUi";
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

const secondary = ui.secondary;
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
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-ink">{candidate.name}</p>
      <p className="mt-0.5 text-sm text-ink-soft">{candidate.designation || "Headline not added"}</p>{facts && <p className="mt-0.5 text-xs text-ink-soft">{facts}</p>}</div>
      <MatchBadge match={candidate.match} /></div>
    <div className="my-4"><MatchSkills match={candidate.match} missingLabel="Not on their profile" /></div>
    <div className="flex flex-wrap gap-2"><Link className={secondary} href={`/candidates/${candidate._id}`}>View profile</Link>
      <Button variant="outline" type="button" disabled={isLoading} aria-pressed={bookmark !== "none"} onClick={() => void toggle()}>
        {bookmark === "none" ? "Save candidate" : bookmark === "shortlisted" ? "Shortlisted · remove" : "Saved · remove"}</Button></div>
  </li>;
}
export default function SuggestedCandidates({ jobId }: { jobId: string }) {
  const [page, setPage] = useState(1);
  const { data: job } = useGetJobByIdQuery(jobId);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetSuggestedCandidatesQuery({ jobId, page }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  return <RecruiterLayout><div className="max-w-4xl space-y-6 pb-12">
    <PageHeader kicker="Your jobs" title={`Suggested candidates${job?.data.title ? ` for ${job.data.title}` : ""}`} action={<Button asChild variant="outline"><Link href="/recruiter/jobs">All jobs</Link></Button>}>People with a public profile whose skills fit this job. Read their profile before you decide.</PageHeader>
    <section aria-label="Suggested candidates" className={`overflow-hidden rounded-2xl border border-line bg-white shadow-sm ${isFetching && !isLoading ? "opacity-70" : ""}`}>
      {isLoading && <div className="m-5 h-40 jh-skeleton rounded-2xl" aria-label="Loading candidates" />}
      {isError && <p role="alert" className="p-5 text-sm text-red-700">{apiErrorMessage(error, "Could not load candidates.")} <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></p>}
      {data?.needsSkills && <p className="p-10 text-center text-sm text-ink-soft"><Link className="font-semibold text-ink underline" href={`/recruiter/jobs/${jobId}/edit`}>Add skills to this job</Link> to see matching candidates.</p>}
      {data && !data.needsSkills && !data.candidates.length && <p className="p-10 text-center text-sm text-ink-soft">No matching candidates yet. New people appear here as they join or update their profile.</p>}
      {!!data?.candidates.length && <ul className="divide-y divide-line">{data.candidates.map((candidate) => <Candidate key={candidate._id} candidate={candidate} />)}</ul>}
      {!!data?.plan?.hidden && <p className="border-t border-line bg-canvas p-5 text-sm text-ink">Your plan shows the {data.plan.limit} best matches. {data.plan.hidden} more {data.plan.hidden === 1 ? "person matches" : "people match"} this job. <Link href="/recruiter/billing" className="font-semibold text-ink underline">See plans</Link></p>}
      <Pager pagination={data?.pagination} busy={isFetching} onPage={setPage} />
    </section>
  </div></RecruiterLayout>;
}
