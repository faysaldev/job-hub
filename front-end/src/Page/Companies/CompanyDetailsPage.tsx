"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import type { CompanyProfile } from "@/src/types";
import { useGetSingleCompanyQuery } from "@/src/redux/features/company/companyApi";
import { useGetFollowedCompaniesQuery, useSetCompanyFollowMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { useAuth } from "@/src/hooks/useAuth";
import { Building2, Check, ExternalLink, MapPin, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { peopleText } from "@/src/lib/jobSearch";
import { Button, buttonVariants } from "@/src/components/ui/button";
import CompanyCover from "@/src/components/common/CompanyCover";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import JobRow, { type RowJob } from "@/src/components/jobs/JobRow";
import { useActiveSection } from "@/src/hooks/useActiveSection";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { Bars, Columns, Facts, Pairs, Panel, Rows } from "@/src/components/public/blocks";
import { VerifiedBadge } from "@/src/components/public/CompanyTile";
import DetailHeader from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import { IconField } from "@/src/components/public/SearchFrame";
import { toast } from "sonner";
import CompanyReviews from "@/src/components/reviews/CompanyReviews";
import { SCORE_LABELS } from "@/src/components/reviews/reviewLabels";
import { Stars } from "@/src/components/reviews/Stars";
import { useGetCompanyReviewsQuery, useGetReplyTimeQuery, type ReviewKind, type ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { FUNDING_STAGES, dollars, equityRange, waitingTime } from "@/src/lib/companyInsights";

const LONG_LIST = 6;
function OpenJobs({ jobs, companyName, logo, note }: { jobs: RowJob[]; companyName: string; logo?: string; note: string }) {
  const [words, setWords] = useState(""), [all, setAll] = useState(false);
  const found = jobs.filter((job) => `${job.title} ${job.location}`.toLowerCase().includes(words.trim().toLowerCase()));
  const shown = all || words ? found : found.slice(0, LONG_LIST);
  return <Panel id="jobs" className="scroll-mt-24" title="Open jobs" action={jobs.length > LONG_LIST && !all && <button type="button" onClick={() => setAll(true)} className="min-h-8 cursor-pointer text-field font-bold text-brand-700 hover:underline">See all {jobs.length}</button>}>
    {!jobs.length ? <p className="text-field text-ink-soft">{note}</p> : <>
      {jobs.length > 3 && <IconField icon={Search} label="Search these jobs" type="search" value={words} onChange={(event) => setWords(event.target.value)} />}
      <Rows label={`Jobs at ${companyName}`} className="*:py-5 *:last:pb-0">{shown.map((job) => <li key={job._id}><JobRow job={job} company={companyName} logo={logo} /></li>)}</Rows>
      {!shown.length && <p role="status" className="text-sm text-ink-soft">No open job here matches “{words}”.</p>}</>}
  </Panel>;
}

/** Follows the page and marks the part being read. Interviews are the second half of the reviews. */
function PartTabs({ jobs, reviews, interviews, kind, onKind }: { jobs: number; reviews: number; interviews: number; kind: ReviewKind; onKind: (kind: ReviewKind) => void }) {
  const active = useActiveSection(["about", "jobs", "reviews"], "-30% 0px -50% 0px");
  const tabs: Array<[string, string, string, ReviewKind?]> = [["about", "about", "About"], ["jobs", "jobs", `Open jobs (${jobs})`], ["reviews", "reviews", `Reviews (${reviews})`, "review"], ["interviews", "reviews", `Interviews (${interviews})`, "interview"]];
  return <nav aria-label="Parts of this page" className="border-b border-line"><ul className="flex gap-7 overflow-x-auto">{tabs.map(([key, part, label, next]) => { const on = active === part && (!next || next === kind); return (
    <li key={key}><a href={`#${part}`} onClick={() => next && onKind(next)} aria-current={on ? "true" : undefined} className={`flex min-h-11.5 items-center border-b-3 text-field font-bold whitespace-nowrap transition-colors ${on ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>{label}</a></li>); })}</ul></nav>;
}

/** `first` is the company as the server read it, so the page is complete before any script runs. */
const CompanyDetailsPage = ({ first }: { first?: CompanyProfile }) => {
  const { id } = useParams();
  const { isJobSeeker, sessionChecked } = useAuth();
  const { data: followedCompanies = [], isLoading: followingLoading } = useGetFollowedCompaniesQuery(undefined,
    { skip: !sessionChecked || !isJobSeeker });
  const [setFollow, { isLoading: updatingFollow }] = useSetCompanyFollowMutation();
  const isFollowing = followedCompanies.includes(String(id));
  const toggleFollow = async () => {
    try {
      await setFollow({ companyId: String(id), following: !isFollowing }).unwrap();
      toast.success(isFollowing ? "Employer unfollowed" : "Employer followed. New job alerts are enabled.");
    } catch (error: any) { toast.error(error?.data?.message || "Could not update employer follow"); }
  };
  const {
    data: response,
    isLoading,
    error,
  } = useGetSingleCompanyQuery(id as string);
  const company = response?.data ?? first;
  const [kind, setKind] = useState<ReviewKind>("review");
  const { data: said } = useGetCompanyReviewsQuery({ companyId: String(id), kind: "review", page: 1, sort: "newest" }, { skip: !company });
  const { data: replyTime } = useGetReplyTimeQuery(String(id), { skip: !company });

  if (isLoading && !company) return <div className="bg-canvas"><DetailLoading what="company" /></div>;
  if (!company || (error && "status" in error && error.status === 404)) return <div className="bg-canvas"><div className="jh-container py-20"><EmptyState title="Company not found" description="This company may have closed its account."><Link href="/companies" className={buttonVariants()}>See all companies</Link></EmptyState></div></div>;

  const jobs = (company.jobs || []) as RowJob[], startup = company.startup;
  const reviews = company.reviewStats?.reviews || 0;
  const summary = said?.summary, interviews = summary?.interviews.count ?? company.reviewStats?.interviews ?? 0;
  const scores = (Object.entries(summary?.reviews.scores || {}) as [ScoreName, number | null][]).flatMap(([name, value]) => value === null ? [] : [{ name: SCORE_LABELS[name], value, text: value.toFixed(1).replace(".0", "") }]);
  const places = [...new Set(jobs.map((job) => job.locationType))], onSite = places.some((place) => place !== "remote"), remote = places.some((place) => place !== "onsite");
  const glance: Array<[string, React.ReactNode]> = [["Founded", startup?.foundedYear], ["Answers applicants", replyTime && `In ${waitingTime(replyTime.medianHours)}`], ["Funding", startup?.stage && FUNDING_STAGES[startup.stage]], ["Raised", startup?.totalRaised !== undefined && dollars(startup.totalRaised)],
    ["Shares for new hires", startup && equityRange(startup)], ["Investors", startup?.investors?.join(", ")], ["Works from", jobs.length > 0 && (onSite && remote ? "Office and remote" : remote ? "Remote" : "Office")], ["On JobHub since", company.createdAt && new Date(company.createdAt).getFullYear()]];
  return (
    <div className="bg-canvas">
      <DetailHeader title={company.companyName} badge={company.verification?.status === "verified" && <VerifiedBadge />}
        cover={<CompanyCover name={company.companyName} className="size-full" />} picture={<CompanyLogo name={company.companyName} src={company.companyLogo} className="size-22" />}
        facts={<Facts items={[[Building2, company.industries], [MapPin, company.companyLocation], [Users, peopleText(company.companySize)]]} />}
        actions={<>{isJobSeeker && <Button variant={isFollowing ? "outline" : "default"} onClick={() => void toggleFollow()} disabled={followingLoading || updatingFollow} aria-pressed={isFollowing} aria-label={isFollowing ? "Stop following this company" : "Follow for new jobs"}>{isFollowing ? <Check /> : <Plus />}{isFollowing ? "Following" : "Follow"}</Button>}
          {company.website && /^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}><ExternalLink />Visit website</a>}</>} />
      <div className="jh-container flex flex-col gap-6 pt-5 pb-18">
        <PartTabs jobs={jobs.length} reviews={reviews} interviews={interviews} kind={kind} onKind={setKind} />
        <Columns main={<>
          <Panel id="about" className="scroll-mt-24" title={`About ${company.companyName}`}><p className="leading-relaxed whitespace-pre-line text-ink">{company.description || "This company has not written a description yet."}</p></Panel>
          <OpenJobs jobs={jobs} companyName={company.companyName} logo={company.companyLogo} note={`No open jobs right now.${isJobSeeker && !isFollowing ? " Follow this company to hear about new ones." : ""}`} />
          <CompanyReviews companyId={company._id} companyName={company.companyName} kind={kind} onKind={setKind} />
        </>} side={<>
          {reviews > 0 && <Panel title="Rating"><div className="flex items-center gap-4"><p className="text-notice leading-none font-bold tracking-[-.03em] text-ink">{company.reviewStats?.average?.toFixed(1)}</p><div className="space-y-0.5"><Stars value={company.reviewStats?.average || 0} size={17} /><p className="text-note text-ink-soft">From {reviews} {reviews === 1 ? "review" : "reviews"}</p></div></div>
            {scores.length > 0 && <Bars marks="Marks out of 5" items={scores} max={5} />}
            {summary && summary.reviews.recommendPercent !== null && <p className="text-note text-ink-soft">{summary.reviews.recommendPercent}% would tell a friend to work here.</p>}</Panel>}
          {glance.some(([, value]) => value) && <Panel title="At a glance"><Pairs items={glance} />{startup?.equityNote && <p className="text-note text-ink-soft">{startup.equityNote}</p>}</Panel>}
          {interviews > 0 && <Panel title="Interview experience"><p className="text-sm leading-relaxed text-ink-soft">{interviews} {interviews === 1 ? "person" : "people"} shared {interviews === 1 ? "one" : "theirs"}.{summary?.interviews.positivePercent != null && ` ${summary.interviews.positivePercent}% had a good one.`}</p>
            <a href="#reviews" onClick={() => setKind("interview")} className={buttonVariants({ variant: "outline", className: "w-full" })}>Read them</a></Panel>}
        </>} />
      </div>
    </div>
  );
};

export default CompanyDetailsPage;
