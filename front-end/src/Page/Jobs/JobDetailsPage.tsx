"use client";

import { notFound, useParams } from "next/navigation";
import Link from "next/link";
import { Briefcase, Calendar, Coins, Gift, GraduationCap, HeartPulse, Hourglass, House, Laptop, MapPin, Plane, Share2, Users, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import CompanyCover from "@/src/components/common/CompanyCover";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { AgoText } from "@/src/components/common/DateText";
import Picture from "@/src/components/common/Picture";
import StageLine, { STAGE_STEPS } from "@/src/components/common/StageLine";
import ApplyJobModal from "@/src/components/jobs/ApplyJobModal";
import JobTile, { tileGrid } from "@/src/components/jobs/JobTile";
import ReportJobButton from "@/src/components/jobs/ReportJobButton";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import JobMatchCard from "@/src/components/matching/JobMatchCard";
import SalaryComparisonCard from "@/src/components/matching/SalaryComparisonCard";
import { Columns, Facts, Panel, Strip, Ticks, Who, textLink } from "@/src/components/public/blocks";
import { VerifiedBadge } from "@/src/components/public/CompanyTile";
import DetailHeader from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import PublicPage from "@/src/components/public/PublicPage";
import ReferButton from "@/src/components/referrals/ReferButton";
import ReferralCapture from "@/src/components/referrals/ReferralCapture";
import { badgeVariants } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { waitingTime } from "@/src/lib/companyInsights";
import { closingText, daysLeft, formatJobSalary, jobPay, jobWord, relatedJobs } from "@/src/lib/jobPresentation";
import { peopleText } from "@/src/lib/jobSearch";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";
import { useGetJobByIdQuery, useGetJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";

interface PopulatedJob {
  _id: string;
  title: string;
  category?: string;
  subcategory?: string;
  country?: string;
  experienceLevel?: string;
  bannerUrl?: string;
  company:
    | string
    | {
        _id?: string;
        userId?: string;
        companyName: string;
        companyLogo?: string;
        industries?: string;
        companyLocation?: string;
        companySize?: string;
        description?: string;
        reviewStats?: { average: number | null; reviews: number };
        website?: string;
        verification?: { status?: string };
      };
  location: string;
  type: string;
  locationType?: string;
  positions?: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: string;
  salaryCurrency?: string;
  salary?: string;
  posted?: string;
  createdAt?: string;
  publishedAt?: string;
  description: string;
  skills: string[];
  applicationDeadline?: string;
  screeningQuestions?: unknown[];
  responsibilities?: string[];
  requirements?: string[];
  benefits?: string[];
}

/** Open jobs most like this one. Says nothing when there are none. */
function RelatedJobs({ job }: { job: PopulatedJob }) {
  const { data } = useGetJobsQuery({ limit: 24 });
  const candidates = relatedJobs(job, (data?.data?.jobs || []) as unknown as DiscoveryJob[], 3);
  if (!candidates.length) return null;
  return (
    <section aria-labelledby="similar-heading" className="pt-2 pb-20"><div className="jh-container flex flex-col gap-8">
      <h2 id="similar-heading" className="text-part font-bold tracking-[-.015em] text-ink">Similar jobs</h2>
      <ul className={tileGrid}>{candidates.map((candidate) => <li key={candidate._id}><JobTile job={candidate} /></li>)}</ul>
    </div></section>
  );
}

const BENEFIT_ICONS: Array<[RegExp, LucideIcon]> = [[/health|medical|dental|insur|well/i, HeartPulse], [/leave|holiday|vacation|days off|travel/i, Plane], [/laptop|equipment|computer/i, Laptop], [/learn|train|course|conference|book/i, GraduationCap], [/remote|home|flexib/i, House], [/bonus|equity|stock|share|pension|pay/i, Coins]];
const benefitIcon = (text: string) => BENEFIT_ICONS.find(([words]) => words.test(text))?.[1] ?? Gift;

/** What follows after sending, with the employer's usual reply time when it is known. */
function NextSteps({ companyId, companyName }: { companyId?: string; companyName: string }) {
  const { data: reply } = useGetReplyTimeQuery(companyId || "", { skip: !companyId });
  return <div className="flex flex-col gap-3.5 border-t border-line pt-4.5"><h3 className="text-field font-bold text-ink">What happens next</h3><StageLine at={0} steps={STAGE_STEPS.slice(0, 4)} />
    <p className="text-note text-ink-soft">{reply ? `${companyName} usually answers in ${waitingTime(reply.medianHours)}.` : "You see each step under your applications."}</p></div>;
}

/** `first` is the job as the server read it, so the page is complete before any script runs. */
const JobDetailsPage = ({ first }: { first?: unknown }) => {
  const params = useParams();
  const details = params?.details as string;

  const { data: apiResponse, isLoading, error, refetch } = useGetJobByIdQuery(details);

  const job = (apiResponse?.data ?? first) as PopulatedJob | undefined;
  if (isLoading && !job) return <PublicPage className="bg-canvas"><DetailLoading what="job" /></PublicPage>;

  if (error && (!job || ("status" in error && error.status === 404))) {
    // A network outage or 503 is not a missing job. Offer a real recovery action.
    const status = "status" in error ? error.status : undefined;
    if (status === 404) notFound();
    return (
      <PublicPage className="bg-canvas">
        <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-5 py-24 text-center" role="alert">
          <Briefcase className="mb-5 h-12 w-12 text-ink-soft" aria-hidden="true" />
          <h1 className="text-2xl font-semibold text-ink">Job details are temporarily unavailable</h1>
          <p className="mt-3 text-ink-soft">Your connection or the jobs service may be unavailable. You can retry without losing your place.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => void refetch()} >Try again</Button>
            <Button asChild variant="outline"><Link href="/job">Browse jobs</Link></Button>
          </div>
        </div>
      </PublicPage>
    );
  }
  if (!job) notFound();

  const companyObj = typeof job.company === "object" ? job.company : null;
  const companyName =
    companyObj?.companyName ||
    (typeof job.company === "string" ? job.company : "Unknown Company");
  const companyLogo = companyObj?.companyLogo;
  const companyId = companyObj?._id;
  const postedAt = job.publishedAt || job.createdAt, questionCount = job.screeningQuestions?.length || 0;
  const handleShare = async () => {
    try {
      if (navigator.share)
        await navigator.share({ title: job.title, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied!");
      }
    } catch {
      /* ignore */
    }
  };
  const days = daysLeft(job.applicationDeadline), closed = days !== null && days < 0;
  const pay = jobPay(job, false), yearlyPay = !job.salaryPeriod || job.salaryPeriod === "yearly", period = yearlyPay ? "year" : { hourly: "hour", daily: "day", weekly: "week", monthly: "month" }[job.salaryPeriod!] ?? "year";
  const lists = [["What you will do", job.responsibilities], ["What we look for", job.requirements]] as const;
  return (
    <PublicPage className="bg-canvas max-lg:pb-20">
      <DetailHeader title={job.title} cover={job.bannerUrl ? <Picture src={job.bannerUrl} alt={`Banner for ${job.title}`} width={1200} height={400} sizes="(min-width: 1280px) 1240px, 100vw" first className="size-full object-cover" /> : <CompanyCover name={companyName} className="size-full" />}
        picture={<CompanyLogo name={companyName} src={companyLogo} className="size-22" />}
        subtitle={<div className="flex flex-wrap items-center gap-3">{companyId ? <Link href={`/company/${companyId}`} className={textLink}>{companyName}</Link> : <span className="font-bold text-ink">{companyName}</span>}{companyObj?.verification?.status === "verified" && <VerifiedBadge />}</div>}
        facts={<Facts items={[[MapPin, job.location], [Calendar, postedAt && <>Posted <AgoText value={postedAt} /></>], days !== null && [Hourglass, closingText(days)], (job.positions || 0) > 1 && [Users, `${job.positions} openings`]]} />}
        actions={<><SaveJobButton jobId={job._id} /><Button variant="outline" onClick={handleShare}><Share2 />Share</Button><ReferButton jobId={job._id} className={buttonVariants({ variant: "outline" })} /></>}>
        <ReferralCapture jobId={job._id} />
      </DetailHeader>
      <div className="jh-container pt-8 pb-18"><Columns main={<>
        <Strip items={[[`Pay for ${period === "hour" ? "an" : "a"} ${period}`, pay], ["Workplace", jobWord(job.locationType)], ["Job type", jobWord(job.type)], ["Level", jobWord(job.experienceLevel)]]} />
        <Panel title="About this job"><p className="leading-relaxed whitespace-pre-line text-ink">{job.description}</p>
          {lists.map(([title, items]) => !!items?.length && <div key={title} className="space-y-4"><h3 className="text-prose leading-snug font-bold text-ink">{title}</h3><Ticks items={items} /></div>)}
          {!!job.skills?.length && <div className="space-y-4"><h3 className="text-prose leading-snug font-bold text-ink">Skills</h3><ul className="flex flex-wrap gap-1.5">{job.skills.map((skill) => <li key={skill}><Link href={`/job?s=${encodeURIComponent(skill)}`} title={`Jobs with ${skill}`} className={badgeVariants({ variant: "brand", className: "transition-colors hover:bg-brand-200" })}>{skill}</Link></li>)}</ul></div>}</Panel>
        {!!job.benefits?.length && <Panel title="Benefits"><ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3.5">{job.benefits.map((benefit, index) => { const Icon = benefitIcon(benefit); return <li key={index} className="flex gap-3 text-field leading-snug font-bold text-ink"><Icon aria-hidden="true" className="size-5.5 shrink-0 text-brand" strokeWidth={1.8} /><span className="min-w-0 wrap-break-word">{benefit}</span></li>; })}</ul></Panel>}
        <JobMatchCard jobId={job._id} />
        <SalaryComparisonCard job={job} />
        <ReportJobButton targetId={job._id} light />
      </>} side={<>
        <Panel as="div" className="gap-4.5"><div className="space-y-0.5"><p className="text-part font-bold tracking-[-.015em] text-ink">{pay || formatJobSalary(job.salaryMin, job.salaryMax)}</p>{pay && <p className="text-note text-ink-soft">{period === "hour" ? "An" : "A"} {period}, before tax</p>}</div>
          <ApplyJobModal jobId={job._id} jobTitle={job.title} companyName={companyName} companyLogo={companyLogo} pay={jobPay(job)} closed={closed}
            bar={<><p className="truncate font-bold text-ink">{pay}</p><p className="truncate text-note text-ink-soft">{days === null ? companyName : closingText(days)}</p></>} />
          <p className="text-note text-ink-soft">{closed ? "This job no longer takes applications." : questionCount ? `Applying is free. You need a resume and answers to ${questionCount} ${questionCount === 1 ? "question" : "questions"}.` : "Applying is free. You need a resume and about five minutes."}</p>
          <NextSteps companyId={companyId} companyName={companyName} /></Panel>
        <Panel title="About the company"><Who picture={<CompanyLogo name={companyName} src={companyLogo} className="size-10.5" />} name={companyName} note={peopleText(companyObj?.companySize) || companyObj?.industries || companyObj?.companyLocation} />
          {companyObj?.description && <p className="line-clamp-5 text-sm leading-relaxed text-ink-soft">{companyObj.description}</p>}
          {companyId && <Link href={`/company/${companyId}`} className={buttonVariants({ variant: "outline", className: "w-full" })}>See company</Link>}</Panel>
      </>} /></div>
      <RelatedJobs job={job} />
    </PublicPage>
  );
};

export default JobDetailsPage;
