"use client";

import { useParams } from "next/navigation";
import type { CompanyProfile } from "@/src/types";
import { useGetSingleCompanyQuery } from "@/src/redux/features/company/companyApi";
import { useGetFollowedCompaniesQuery, useSetCompanyFollowMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { useAuth } from "@/src/hooks/useAuth";
import { BadgeCheck, BellOff, BellPlus, Briefcase, Clock, Globe, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import Picture from "@/src/components/common/Picture";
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
  const about = [["Industry", company.industries], ["Company size", company.companySize && `${company.companySize} employees`], ["Location", company.companyLocation],
    ["On JobHub since", company.createdAt && new Date(company.createdAt).getFullYear()]].filter(([, value]) => value);
  return (
    <div className="bg-canvas">
      <DetailHeader back={{ href: "/companies", label: "All companies" }} title={company.companyName} subtitle={company.industries}
        picture={<CompanyLogo name={company.companyName} src={company.companyLogo} className="size-20 text-3xl" />}
        facts={<>{company.companyLocation && <Fact icon={MapPin}>{company.companyLocation}</Fact>}{company.companySize && <Fact icon={Users}>{company.companySize} employees</Fact>}
          {!!company.reviewStats?.reviews && <li><a href="#reviews" className="inline-flex items-center gap-2 underline-offset-4 hover:underline"><Stars value={company.reviewStats.average || 0} />{company.reviewStats.average?.toFixed(1)} · {company.reviewStats.reviews} {company.reviewStats.reviews === 1 ? "review" : "reviews"}</a></li>}
          {replyTime && <Fact icon={Clock}>Usually replies to applications in {waitingTime(replyTime.medianHours)}</Fact>}</>}
        badges={company.verification?.status === "verified" && <Badge variant="brand"><BadgeCheck />Verified employer</Badge>}
        actions={<>{isJobSeeker && <Button variant={isFollowing ? "outline" : "default"} onClick={() => void toggleFollow()} disabled={followingLoading || updatingFollow} aria-pressed={isFollowing}>{isFollowing ? <BellOff /> : <BellPlus />}{isFollowing ? "Unfollow employer" : "Follow for new jobs"}</Button>}
          {company.website && /^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}><Globe />Website</a>}</>} />
      <div className="jh-container grid items-start gap-6 py-10 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <DetailCard title={jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "job" : "jobs"}` : "Open jobs"}>
            {!jobs.length && <p className="text-ink-soft">No open jobs right now.{isJobSeeker && !isFollowing ? " Follow this company to hear about new ones." : ""}</p>}
            <ul className="space-y-3">{jobs.map((job: any) => (
              <li key={job._id} className="rounded-xl border border-line p-4 transition hover:border-brand-200 hover:shadow-sm">{job.bannerUrl && <Picture src={job.bannerUrl} alt="" width={1200} height={400} sizes="(min-width: 1280px) 800px, 100vw" className="mb-4 h-32 w-full rounded-lg object-cover" />}
                <div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><h3 className="font-semibold text-ink"><Link href={`/job/${job._id}`} className="hover:text-brand">{job.title}</Link></h3>
                  <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft"><Fact icon={MapPin}>{job.location || "Remote"}</Fact><Fact icon={Briefcase}>{jobWord(job.type)}</Fact><li>{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</li></ul></div>
                  <Link href={`/job/${job._id}`} aria-label={`View ${job.title}`} className={buttonVariants({ size: "sm" })}>View job</Link></div></li>))}</ul>
          </DetailCard>
          <CompanyReviews companyId={company._id} companyName={company.companyName} />
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24"><DetailCard title="About the company"><p className="whitespace-pre-line leading-7 text-ink-soft">{company.description || "This company has not written a description yet."}</p>
          <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">{about.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-ink-soft">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>)}</dl></DetailCard>
          {company.startup && <StartupCard startup={company.startup} />}</aside>
      </div>
    </div>
  );
};

export default CompanyDetailsPage;
