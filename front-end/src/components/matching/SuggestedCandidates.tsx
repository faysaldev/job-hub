"use client";
import { useState } from "react";
import Link from "next/link";
import { Bookmark, CalendarCheck, MapPin } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Rows, Tags, Ticks, Who, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { START_WORDS } from "@/src/lib/profileWords";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSuggestedCandidatesQuery, type SuggestedCandidate } from "@/src/redux/features/matching/matchingApi";
import { useUpdateCandidateEngagementMutation } from "@/src/redux/features/seeker/seekerApi";
import Pager from "./Pager";

function Candidate({ candidate }: { candidate: SuggestedCandidate }) {
  const [update, { isLoading }] = useUpdateCandidateEngagementMutation(), [bookmark, setBookmark] = useState(candidate.bookmark), saved = bookmark !== "none";
  const toggle = async () => {
    try { const result = await update({ id: candidate._id, action: saved ? "remove" : "save" }).unwrap(); setBookmark(result.data.status); }
    catch (error) { toast.error(apiErrorMessage(error, "This person was not saved")); }
  };
  return <li className="flex flex-wrap items-center gap-x-5 gap-y-3.5">
    <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5"><Who picture={<Avatar name={candidate.name} src={candidate.image || undefined} className="size-12.5" />} name={<Link href={`/candidates/${candidate._id}`} className="text-prose hover:text-brand">{candidate.name}</Link>} note={candidate.designation || "No headline yet"} />
      <Facts items={[[MapPin, candidate.userLocation], [CalendarCheck, START_WORDS[candidate.availability || ""]]]} /><Tags items={candidate.match.matchedSkills} max={6} label="Skills this job asks for" /></div>
    <Badge variant="brand">{candidate.match.score}% fit</Badge>
    <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href={`/candidates/${candidate._id}`}>View profile</Link></Button><Button type="button" disabled={isLoading} aria-pressed={saved} variant={saved ? "outline" : "default"} onClick={() => void toggle()}><Bookmark className={saved ? "fill-current" : undefined} />{saved ? "Saved" : "Save person"}</Button></div>
  </li>;
}
export default function SuggestedCandidates({ jobId }: { jobId: string }) { return <RecruiterLayout><Suggestions jobId={jobId} /></RecruiterLayout>; }
function Suggestions({ jobId }: { jobId: string }) {
  const [page, setPage] = useState(1), { data: job } = useGetJobByIdQuery(jobId);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetSuggestedCandidatesQuery({ jobId, page }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  const total = data?.pagination.total || 0, skills = job?.data.skills?.length || 0;
  return <div className="flex flex-col gap-6">
    <PageHeader title="People who fit this job" action={<Button asChild variant="outline"><Link href="/recruiter/jobs">Back to jobs</Link></Button>}>{job?.data.title ? `${job.data.title}. ` : ""}They are on JobHub and have not applied.</PageHeader>
    {isError ? <ErrorState title="These people could not be loaded" description={apiErrorMessage(error, "Check your connection and try again.")} onRetry={() => void refetch()} /> : <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      <ListState loading={isLoading} error={false} retry={() => undefined} what="people" />
      {data && <Panel title={data.candidates.length ? `${total} ${total === 1 ? "person fits" : "people fit"}` : "Nobody yet"} className={isFetching ? "opacity-70" : undefined}>
        {data.needsSkills ? <p className="text-field text-ink-soft"><Link className={textLink} href={`/recruiter/jobs/${jobId}/edit`}>Add skills to this job</Link> to see who fits.</p>
          : data.candidates.length ? <Rows className="*:py-5">{data.candidates.map((candidate) => <Candidate key={candidate._id} candidate={candidate} />)}</Rows> : <p className="text-field text-ink-soft">New people appear here as they join or change their profile.</p>}
        <Pager bare pagination={data.pagination} busy={isFetching} onPage={setPage} /></Panel>}
      {!!data?.plan?.hidden && <Panel as="div"><p className="text-field text-ink">Your plan shows the {data.plan.limit} people who fit best. {data.plan.hidden} more {data.plan.hidden === 1 ? "fits" : "fit"} this job. <Link href="/recruiter/billing" className={textLink}>See plans</Link></p></Panel>}</>}
      side={<Panel title="Why these people"><p className="text-sm leading-relaxed text-ink-soft">We compare skills, level, place and pay. Names and pictures play no part.</p><Ticks items={[skills > 1 ? `Has at least one of your ${skills} skills` : "Has the skill you ask for", "Closest level and place first", "Chose to be found by employers"]} /></Panel>} />}
  </div>;
}
