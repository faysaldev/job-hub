"use client";

import { notFound, useParams } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Briefcase, CalendarDays, CircleCheck, CircleDollarSign, Globe, Heart, MapPin, Share2, Users } from "lucide-react";
import DateText from "@/src/components/common/DateText";
import Picture from "@/src/components/common/Picture";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import DetailHeader, { DetailCard, Fact } from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useGetJobByIdQuery, useGetJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useSaveJobMutation, useDeleteSavedJobMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { useGetSavedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { formatJobSalary, jobWord, relatedJobs } from "@/src/lib/jobPresentation";
import { useAuth } from "@/src/hooks/useAuth";
import { toast } from "sonner";
import CompanyInsights from "@/src/components/reviews/CompanyInsights";
import JobMatchCard from "@/src/components/matching/JobMatchCard";
import SalaryComparisonCard from "@/src/components/matching/SalaryComparisonCard";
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

/** Uses the existing public search endpoint; never shows an empty recommendation card. */
function RelatedJobsCard({ job }: { job: PopulatedJob }) {
  const { data, isFetching, isError } = useGetJobsQuery({ limit: 24 });
  const candidates = relatedJobs(job, data?.data?.jobs || [], 3);
  return (
    <DetailCard title="Similar jobs">
      {isFetching && !data ? <p role="status" className="text-sm text-ink-soft">Finding related positions…</p> : null}
      {isError ? <p role="status" className="mb-3 text-sm text-ink-soft">Recommendations are temporarily unavailable.</p> : null}
      {!isFetching && !isError && candidates.length === 0 ? (
        <p className="mb-3 text-sm text-ink-soft">No other open roles are available right now.</p>
      ) : null}
      <ul className="space-y-2">
        {candidates.map(candidate => (
          <li key={candidate._id || candidate.id}>
            <Link href={`/job/${candidate._id || candidate.id}`} className="block rounded-xl border border-line p-3 transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              <span className="block text-sm font-bold text-ink">{candidate.title}</span>
              <span className="mt-1 block text-xs text-ink-soft">{candidate.location || candidate.locationType || 'Location not specified'} · {formatJobSalary(candidate.salaryMin, candidate.salaryMax, candidate.salaryPeriod, true, candidate.salaryCurrency)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/job" className="mt-4 inline-flex text-sm font-bold text-ink underline underline-offset-4 hover:text-ink-soft">
        Browse all jobs
      </Link>
    </DetailCard>
  );
}

/** `first` is the job as the server read it, so the page is complete before any script runs. */
const JobDetailsPage = ({ first }: { first?: unknown }) => {
  const params = useParams();
  const details = params?.details as string;

  const { data: apiResponse, isLoading, error, refetch } = useGetJobByIdQuery(details);
  const { isAuthenticated, sessionChecked } = useAuth();
  const { data: savedJobIds = [], isFetching: loadingSavedState } = useGetSavedJobIdsQuery(undefined, { skip: !isAuthenticated });
  const [saveJob, { isLoading: isSaving }] = useSaveJobMutation();
  const [deleteSavedJob, { isLoading: isRemoving }] = useDeleteSavedJobMutation();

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
  const isSaved = savedJobIds.includes(job._id);
  const handleSave = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in as a seeker to save this role.");
      return;
    }
    if (loadingSavedState || isSaving || isRemoving) return;
    try {
      if (isSaved) {
        await deleteSavedJob(job._id).unwrap();
        toast.success("Removed from your saved jobs");
      } else {
        await saveJob({ jobId: job._id }).unwrap();
        toast.success("Job saved");
      }
    } catch (e: any) {
      toast.error(e?.data?.message || "Unable to update saved jobs. Please try again.");
    }
  };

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
  const checking = !sessionChecked || (isAuthenticated && loadingSavedState), saving = isSaving || isRemoving;
  const lists = [["What you will do", job.responsibilities], ["What we are looking for", job.requirements], ["Benefits", job.benefits]] as const;
  const facts = [["Pay", salaryRange], ["Job type", jobWord(job.type)], ["Workplace", jobWord(job.locationType)], ["Openings", job.positions], ["Posted", postedDate],
    ["Apply by", job.applicationDeadline && <DateText key="deadline" value={job.applicationDeadline} />]].filter(([, value]) => value) as Array<[string, React.ReactNode]>;
  return (
    <PublicPage className="bg-canvas">
      <DetailHeader back={{ href: "/job", label: "All jobs" }} title={job.title}
        picture={<CompanyLogo name={companyName} src={companyLogo} className="size-20 text-3xl" />}
        subtitle={companyId ? <Link href={`/company/${companyId}`} className="hover:text-brand hover:underline">{companyName}</Link> : companyName}
        facts={<><Fact icon={MapPin}>{job.location}</Fact><Fact icon={CircleDollarSign}>{salaryRange}</Fact><Fact icon={CalendarDays}>Posted {postedDate}</Fact>{!!job.positions && <Fact icon={Users}>{job.positions} {job.positions === 1 ? "opening" : "openings"}</Fact>}</>}
        badges={<><Badge variant="brand">{jobWord(job.type)}</Badge>{job.locationType && <Badge variant="secondary">{jobWord(job.locationType)}</Badge>}{companyObj?.verification?.status === "verified" && <Badge variant="success"><BadgeCheck />Verified employer</Badge>}</>}
        actions={<><Button variant="outline" onClick={handleSave} loading={saving || checking} aria-pressed={isSaved} aria-label={isSaved ? "Remove from saved jobs" : "Save this job"}>{!saving && !checking && <Heart className={isSaved ? "fill-brand text-brand" : ""} />}{isSaved ? "Saved" : "Save"}</Button>
          <Button variant="outline" onClick={handleShare}><Share2 />Share</Button><ReferButton jobId={job._id} className={buttonVariants({ variant: "outline" })} /></>}>
        {job.bannerUrl && <Picture src={job.bannerUrl} alt={`Banner for ${job.title}`} width={1200} height={400} sizes="(min-width: 1280px) 1240px, 100vw" first className="mt-8 h-52 w-full rounded-2xl object-cover" />}
        <ReferralCapture jobId={job._id} />
      </DetailHeader>
      <div className="jh-container grid items-start gap-6 py-10 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <DetailCard title="About this job"><p className="whitespace-pre-line leading-8 text-ink-soft">{job.description}</p></DetailCard>
          {lists.map(([title, items]) => !!items?.length && <DetailCard key={title} title={title}><ul className="space-y-3">{items.map((item, i) => <li key={i} className="flex items-start gap-3 leading-7 text-ink-soft"><CircleCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand" /><span className="min-w-0">{item}</span></li>)}</ul></DetailCard>)}
          {!!job.skills?.length && <DetailCard title="Skills"><ul className="flex flex-wrap gap-2">{job.skills.map((skill) => <li key={skill}><Badge variant="secondary" className="px-3 py-1 text-sm">{skill}</Badge></li>)}</ul></DetailCard>}
          {/* Related open roles share the public /job search; no separate API. */}
          <RelatedJobsCard job={job} />
          <ReportJobButton targetId={job._id} light />
        </div>
        <aside className="min-w-0 space-y-6">
          <DetailCard title="Apply for this job">
            <p className="-mt-2 mb-5 text-sm leading-6 text-ink-soft">{questionCount ? `You will answer ${questionCount} ${questionCount === 1 ? "question" : "questions"} from ${companyName}.` : `Your application goes straight to ${companyName}.`}</p>
            <ApplyJobModal jobId={job._id} jobTitle={job.title} companyName={companyName} />
            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">{facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-ink-soft">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>)}</dl>
          </DetailCard>
          <JobMatchCard jobId={job._id} />
          <SalaryComparisonCard job={job} />
          <DetailCard title={`About ${companyName}`}>
            <ul className="space-y-2.5 text-sm text-ink-soft">{companyObj?.industries && <Fact icon={Briefcase}>{companyObj.industries}</Fact>}<Fact icon={MapPin}>{companyObj?.companyLocation || job.location}</Fact>
              {companyObj?.website && /^https?:\/\//i.test(companyObj.website) && <Fact icon={Globe}><a href={companyObj.website} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-2">Company website</a></Fact>}</ul>
            {companyId && <><div className="mt-3 text-sm text-ink-soft"><CompanyInsights companyId={companyId} stats={companyObj?.reviewStats} /></div><Link href={`/company/${companyId}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-5 w-full" })}>View company</Link></>}
          </DetailCard>
        </aside>
      </div>
    </PublicPage>
  );
};

export default JobDetailsPage;
