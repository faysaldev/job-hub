"use client";

import { notFound, useParams } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Briefcase, CalendarDays, ChartNoAxesColumn, CircleCheck, CircleDollarSign, Clock, Globe, Laptop, MapPin, Share2, Users } from "lucide-react";
import DateText from "@/src/components/common/DateText";
import Picture from "@/src/components/common/Picture";
import CompanyCover from "@/src/components/common/CompanyCover";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import DetailHeader, { DetailCard, Fact } from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useGetJobByIdQuery, useGetJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
import { waitingTime } from "@/src/lib/companyInsights";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";
import { closingText, daysLeft, formatJobSalary, jobWord, relatedJobs } from "@/src/lib/jobPresentation";
import { toast } from "sonner";
import CompanyInsights from "@/src/components/reviews/CompanyInsights";
import JobMatchCard from "@/src/components/matching/JobMatchCard";
import SalaryComparisonCard from "@/src/components/matching/SalaryComparisonCard";
import JobTile from "@/src/components/jobs/JobTile";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import ApplyJobModal from "@/src/components/jobs/ApplyJobModal";
import ReferButton from "@/src/components/referrals/ReferButton";
import ReferralCapture from "@/src/components/referrals/ReferralCapture";
import ReportJobButton from "@/src/components/jobs/ReportJobButton";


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
    <section aria-labelledby="similar-heading" className="border-t border-line bg-white py-16"><div className="jh-container">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h2 id="similar-heading" className="text-2xl font-semibold tracking-tight text-ink">Similar jobs</h2>
        <Link href={job.category ? `/job?category=${encodeURIComponent(job.category)}` : "/job"} className={buttonVariants({ variant: "outline", size: "sm" })}>See more</Link></div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{candidates.map((candidate) => <JobTile key={candidate._id} job={candidate} />)}</div>
    </div></section>
  );
}

/** What follows after sending, with the employer's usual reply time when it is known. */
function NextSteps({ companyId, companyName, questions }: { companyId?: string; companyName: string; questions: number }) {
  const { data: reply } = useGetReplyTimeQuery(companyId || "", { skip: !companyId });
  const steps = [questions ? `Send your resume, a letter and ${questions} ${questions === 1 ? "answer" : "answers"}.` : "Send your resume and a short letter.",
    reply ? `${companyName} usually replies in ${waitingTime(reply.medianHours)}.` : `${companyName} reads it.`, "Follow each stage under your applications."];
  return <div className="mt-6 border-t border-line pt-5"><h3 className="text-sm font-semibold text-ink">What happens next</h3>
    <ol className="mt-3 space-y-3">{steps.map((text, index) => <li key={index} className="flex gap-3 text-sm leading-6 text-ink-soft"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">{index + 1}</span>{text}</li>)}</ol></div>;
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
  const salaryRange = formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, false, job.salaryCurrency);
  const postedAt = job.publishedAt || job.createdAt;
  const postedDate = postedAt
    ? <DateText value={postedAt} />
    : job.posted || "Recently";

  const questionCount = job.screeningQuestions?.length || 0;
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
  const lists = [["What you will do", job.responsibilities], ["What we are looking for", job.requirements], ["Benefits", job.benefits]] as const;
  const facts = [[CircleDollarSign, "Pay", salaryRange], [Briefcase, "Job type", jobWord(job.type)], [Laptop, "Workplace", jobWord(job.locationType)], [ChartNoAxesColumn, "Experience", job.experienceLevel && `${jobWord(job.experienceLevel)} level`],
    [Users, "Openings", job.positions], [CalendarDays, "Apply by", job.applicationDeadline && <DateText key="deadline" value={job.applicationDeadline} />]].filter(([, , value]) => value) as Array<[React.ElementType, string, React.ReactNode]>;
  return (
    <PublicPage className="bg-canvas max-lg:pb-20">
      <DetailHeader back={{ href: "/job", label: "All jobs" }} title={job.title}
        cover={job.bannerUrl ? <Picture src={job.bannerUrl} alt={`Banner for ${job.title}`} width={1200} height={400} sizes="(min-width: 1280px) 1240px, 100vw" first className="size-full object-cover" /> : <CompanyCover name={companyName} className="size-full" />}
        picture={<CompanyLogo name={companyName} src={companyLogo} className="size-20 rounded-2xl text-3xl sm:size-24" />}
        subtitle={companyId ? <Link href={`/company/${companyId}`} className="hover:text-brand hover:underline">{companyName}</Link> : companyName}
        facts={<><Fact icon={MapPin}>{job.location}</Fact><Fact icon={CalendarDays}>Posted {postedDate}</Fact>{days !== null && <Fact icon={Clock}><span className={days <= 7 ? "font-medium text-destructive" : ""}>{closingText(days)}</span></Fact>}</>}
        badges={companyObj?.verification?.status === "verified" && <Badge variant="success"><BadgeCheck />Verified employer</Badge>}
        actions={<><SaveJobButton jobId={job._id} /><Button variant="outline" onClick={handleShare}><Share2 />Share</Button><ReferButton jobId={job._id} className={buttonVariants({ variant: "outline" })} /></>}>
        <ReferralCapture jobId={job._id} />
      </DetailHeader>
      <div className="jh-container grid items-start gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{facts.map(([Icon, label, value]) => <div key={label} className="rounded-2xl border border-line bg-white p-4 shadow-xs sm:p-5"><dt className="flex items-center gap-2 text-sm text-ink-soft"><Icon aria-hidden="true" className="size-4 text-brand" />{label}</dt><dd className="mt-1.5 font-semibold wrap-break-word text-ink">{value}</dd></div>)}</dl>
          <DetailCard title="About this job"><p className="whitespace-pre-line leading-8 text-ink-soft">{job.description}</p>
            {!!job.skills?.length && <><h3 className="mt-7 mb-3 text-sm font-semibold text-ink">Skills</h3><ul className="flex flex-wrap gap-2">{job.skills.map((skill) => <li key={skill}><Link href={`/job?s=${encodeURIComponent(skill)}`} title={`Jobs with ${skill}`}><Badge variant="secondary" className="px-3 py-1 text-sm transition-colors hover:bg-brand-50 hover:text-brand-700">{skill}</Badge></Link></li>)}</ul></>}</DetailCard>
          {lists.map(([title, items]) => !!items?.length && <DetailCard key={title} title={title}><ul className="space-y-3">{items.map((item, i) => <li key={i} className="flex items-start gap-3 leading-7 text-ink-soft"><CircleCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand" /><span className="min-w-0">{item}</span></li>)}</ul></DetailCard>)}
          <JobMatchCard jobId={job._id} />
          <SalaryComparisonCard job={job} />
          <DetailCard title={`About ${companyName}`}>
            <div className="flex items-center gap-4"><CompanyLogo name={companyName} src={companyLogo} className="size-14 text-2xl" />
              <ul className="space-y-1.5 text-sm text-ink-soft">{companyObj?.industries && <Fact icon={Briefcase}>{companyObj.industries}</Fact>}<Fact icon={MapPin}>{companyObj?.companyLocation || job.location}</Fact></ul></div>
            {companyId && <div className="mt-4 grid gap-2 text-sm text-ink-soft empty:hidden sm:grid-cols-2"><CompanyInsights companyId={companyId} stats={companyObj?.reviewStats} /></div>}
            <div className="mt-5 flex flex-wrap gap-2.5">{companyId && <Link href={`/company/${companyId}`} className={buttonVariants({ size: "sm" })}>View company</Link>}
              {companyObj?.website && /^https?:\/\//i.test(companyObj.website) && <a href={companyObj.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}><Globe />Company website</a>}</div>
          </DetailCard>
          <ReportJobButton targetId={job._id} light />
        </div>
        <aside className="min-w-0 lg:sticky lg:top-24" aria-label="Apply">
          <DetailCard><p className="text-2xl font-semibold tracking-tight text-ink">{salaryRange}</p>
            <p className="mt-1 mb-5 text-sm text-ink-soft max-lg:mb-0">{closed ? "This job no longer takes applications." : days === null ? "Applying is free." : days === 0 ? "Closes today. Applying is free." : `${closingText(days)} to apply. Applying is free.`}</p>
            <ApplyJobModal jobId={job._id} jobTitle={job.title} companyName={companyName} closed={closed}
              bar={<><p className="truncate font-semibold text-ink">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</p><p className="truncate text-ink-soft">{days === null ? companyName : closingText(days)}</p></>} />
            <NextSteps companyId={companyId} companyName={companyName} questions={questionCount} /></DetailCard>
        </aside>
      </div>
      <RelatedJobs job={job} />
    </PublicPage>
  );
};

export default JobDetailsPage;
