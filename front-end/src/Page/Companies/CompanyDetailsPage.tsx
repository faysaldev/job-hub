"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import type { CompanyProfile } from "@/src/types";
import { useGetSingleCompanyQuery } from "@/src/redux/features/company/companyApi";
import { useGetFollowedCompaniesQuery, useSetCompanyFollowMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { useAuth } from "@/src/hooks/useAuth";
import { BadgeCheck, BellOff, BellPlus, Briefcase, Clock, Globe, MapPin, Star, Users } from "lucide-react";
import Link from "next/link";
import { formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import Picture from "@/src/components/common/Picture";
import CompanyCover from "@/src/components/common/CompanyCover";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import { Input } from "@/src/components/ui/input";
import { useActiveSection } from "@/src/hooks/useActiveSection";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import DetailHeader, { DetailCard, Fact } from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import { toast } from "sonner";
import CompanyReviews from "@/src/components/reviews/CompanyReviews";
import StartupCard from "@/src/components/reviews/StartupCard";
import { Stars } from "@/src/components/reviews/Stars";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
import { waitingTime } from "@/src/lib/companyInsights";

const LONG_LIST = 6;
function JobRows({ jobs, companyName }: { jobs: any[]; companyName: string }) {
  const [words, setWords] = useState(""), [all, setAll] = useState(false);
  const found = jobs.filter((job) => `${job.title} ${job.location}`.toLowerCase().includes(words.trim().toLowerCase()));
  const shown = all || words ? found : found.slice(0, LONG_LIST);
  return <>
    {jobs.length > LONG_LIST && <Input type="search" aria-label={`Search jobs at ${companyName}`} placeholder="Search by title or place" className="mb-4" value={words} onChange={(event) => setWords(event.target.value)} />}
    <ul className="space-y-3">{shown.map((job) => (
      <li key={job._id} className="group relative overflow-hidden rounded-2xl border border-line transition hover:border-brand-200 hover:shadow-md">{job.bannerUrl && <Picture src={job.bannerUrl} alt="" width={1200} height={400} sizes="(min-width: 1280px) 800px, 100vw" className="h-24 w-full object-cover" />}
        <div className="flex flex-wrap items-center justify-between gap-4 p-5"><div className="min-w-0"><h3 className="font-semibold text-ink"><Link href={`/job/${job._id}`} className="after:absolute after:inset-0 group-hover:text-brand">{job.title}</Link></h3>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft"><Fact icon={MapPin}>{job.location || "Remote"}</Fact><Fact icon={Briefcase}>{jobWord(job.type)}</Fact><li className="font-medium text-ink">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</li></ul></div>
          <div className="relative z-1 flex gap-2"><SaveJobButton icon jobId={job._id} title={job.title} /><Link href={`/job/${job._id}`} aria-label={`View ${job.title}`} className={buttonVariants({ size: "sm" })}>View job</Link></div></div></li>))}</ul>
    {!shown.length && <p role="status" className="text-sm text-ink-soft">No open job here matches “{words}”.</p>}
    {shown.length < found.length && <Button variant="outline" className="mt-4 w-full" onClick={() => setAll(true)}>Show all {found.length} jobs</Button>}
  </>;
}

const PARTS = ["about", "jobs", "reviews"];
/** Stays below the site header while the page scrolls and marks the part being read. */
function PartTabs({ counts }: { counts: Record<string, number | undefined> }) {
  const active = useActiveSection(PARTS);
  return <nav aria-label="Parts of this page" className="sticky top-16 z-20 border-b border-line bg-white/95 backdrop-blur-md"><ul className="jh-container flex gap-7">{PARTS.map((part) =>
    <li key={part}><a href={`#${part}`} aria-current={active === part ? "true" : undefined} className={`flex min-h-14 items-center gap-2 border-b-2 text-sm font-semibold transition-colors ${active === part ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-ink"}`}>{jobWord(part)}{!!counts[part] && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-ink">{counts[part]}</span>}</a></li>)}</ul></nav>;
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
  const { data: replyTime } = useGetReplyTimeQuery(String(id), { skip: !company });

  if (isLoading && !company) return <div className="bg-canvas"><DetailLoading what="company" /></div>;
  if (!company || (error && "status" in error && error.status === 404)) return <div className="bg-canvas"><div className="jh-container py-20"><EmptyState title="Company not found" description="This company may have closed its account."><Link href="/companies" className={buttonVariants()}>See all companies</Link></EmptyState></div></div>;

  const jobs = company.jobs || [];
  const reviews = company.reviewStats?.reviews || 0;
  const figures = [[Briefcase, "Open jobs", String(jobs.length)], [Star, "Rating", reviews ? `${company.reviewStats?.average?.toFixed(1)} of 5` : null], [Clock, "Usual reply", replyTime && waitingTime(replyTime.medianHours)], [Users, "Team", company.companySize && `${company.companySize} people`]]
    .filter(([, , value]) => value) as Array<[React.ElementType, string, string]>;
  const about = [["Industry", company.industries], ["Location", company.companyLocation], ["On JobHub since", company.createdAt && new Date(company.createdAt).getFullYear()]].filter(([, value]) => value);
  return (
    <div className="bg-canvas">
      <DetailHeader back={{ href: "/companies", label: "All companies" }} title={company.companyName} subtitle={company.industries}
        cover={<CompanyCover name={company.companyName} className="size-full" />}
        picture={<CompanyLogo name={company.companyName} src={company.companyLogo} className="size-20 rounded-2xl text-3xl sm:size-24" />}
        facts={<>{company.companyLocation && <Fact icon={MapPin}>{company.companyLocation}</Fact>}
          {reviews > 0 && <li><a href="#reviews" className="inline-flex items-center gap-2 underline-offset-4 hover:underline"><Stars value={company.reviewStats?.average || 0} />{company.reviewStats?.average?.toFixed(1)} · {reviews} {reviews === 1 ? "review" : "reviews"}</a></li>}</>}
        badges={company.verification?.status === "verified" && <Badge variant="brand"><BadgeCheck />Verified employer</Badge>}
        actions={<>{isJobSeeker && <Button variant={isFollowing ? "outline" : "default"} onClick={() => void toggleFollow()} disabled={followingLoading || updatingFollow} aria-pressed={isFollowing}>{isFollowing ? <BellOff /> : <BellPlus />}{isFollowing ? "Unfollow employer" : "Follow for new jobs"}</Button>}
          {company.website && /^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}><Globe />Website</a>}</>} />
      <PartTabs counts={{ jobs: jobs.length, reviews }} />
      <div className="jh-container grid items-start gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <section id="about" aria-label="About" className="scroll-mt-36 space-y-6">
            {figures.length > 1 && <dl className="grid grid-cols-2 gap-3 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">{figures.map(([Icon, label, value]) => <div key={label} className="rounded-2xl border border-line bg-white p-5 shadow-xs"><dt className="flex items-center gap-2 text-sm text-ink-soft"><Icon aria-hidden="true" className="size-4 text-brand" />{label}</dt><dd className="mt-1.5 text-xl font-semibold tracking-tight text-ink">{value}</dd></div>)}</dl>}
            <DetailCard title={`About ${company.companyName}`}><p className="whitespace-pre-line leading-8 text-ink-soft">{company.description || "This company has not written a description yet."}</p></DetailCard></section>
          <div id="jobs" className="scroll-mt-36"><DetailCard title={jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "job" : "jobs"}` : "Open jobs"}>
            {jobs.length ? <JobRows jobs={jobs} companyName={company.companyName} /> : <p className="text-ink-soft">No open jobs right now.{isJobSeeker && !isFollowing ? " Follow this company to hear about new ones." : ""}</p>}</DetailCard></div>
          <CompanyReviews companyId={company._id} companyName={company.companyName} />
        </div>
        <aside className="space-y-6 lg:sticky lg:top-36">{about.length > 0 && <DetailCard title="At a glance"><dl className="space-y-3 text-sm">{about.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-ink-soft">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>)}</dl></DetailCard>}
          {company.startup && <StartupCard startup={company.startup} />}
          <DetailCard title="Worked here?"><p className="mb-4 text-sm leading-6 text-ink-soft">Your review helps the next person decide. Your name is not shown.</p><a href="#reviews" className={buttonVariants({ variant: "outline", size: "sm" })}>Go to reviews</a></DetailCard></aside>
      </div>
    </div>
  );
};

export default CompanyDetailsPage;
