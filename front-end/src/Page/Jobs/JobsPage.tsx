/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useCallback, useMemo, memo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Briefcase, CircleDollarSign, Laptop, MapPin, SlidersHorizontal, Users, X } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import SearchSection from "@/src/components/jobs/SearchSection";
import JobFilters from "@/src/components/jobs/JobFilters";
import Pagination from "@/src/components/jobs/Pagination";
import { Fact } from "@/src/components/public/DetailHeader";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import { PAGE_SIZE, SORTS, activeFilters, changeSearch, readSearch, searchPath, searchRequest, showingText, type SearchChange } from "@/src/lib/jobSearch";
import { useAuth } from "@/src/hooks/useAuth";
import MatchBadge from "@/src/components/matching/MatchBadge";
import type { Match } from "@/src/lib/match";
import { useGetJobMatchesQuery } from "@/src/redux/features/matching/matchingApi";
import { useSearchJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { truncate, shouldTruncate } from "@/src/lib/truncate";
import { jobCategories } from "@/src/lib/jobCategories";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ApiJob {
  _id: string;
  title: string;
  category: string;
  subcategory: string;
  type: string;
  location: string;
  locationType: string;
  salaryMin: number;
  salaryMax: number;
  salaryPeriod: string;
  salaryCurrency?: string;
  experienceLevel: string;
  description: string;
  skills: string[];
  applicationDeadline: string;
  positions: number;
  isActive: boolean;
  isSponsored?: boolean;
  sponsoredUntil?: string;
  bannerUrl?: string;
  createdAt: string;
  postedAt?: string;
  company: {
    _id: string;
    userId: string;
    companyLogo: string;
    companyName: string;
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diff = Math.floor((now - then) / 1000); // seconds

  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
  return `${Math.floor(diff / 31536000)}y ago`;
}

// ─── Job Card ─────────────────────────────────────────────────────────────────

const JobCard = memo(({ job, match }: { job: ApiJob; match?: Match | null }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const deadlineDate = useMemo(
    () =>
      new Date(job.applicationDeadline).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [job.applicationDeadline],
  );

  const isExpiringSoon = useMemo(() => {
    const daysLeft = Math.ceil(
      (new Date(job.applicationDeadline).getTime() - Date.now()) / 86400000,
    );
    return daysLeft <= 7 && daysLeft >= 0;
  }, [job.applicationDeadline]);

  const company = job.company?.companyName || "Company name not given";
  return (
    <article className="jh-rise rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg sm:p-6">
      <div className="flex items-start gap-4">
        <CompanyLogo name={company} src={job.company?.companyLogo} className="size-13" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="min-w-0 text-lg font-semibold tracking-tight text-ink"><Link href={`/job/${job._id}`} className="hover:text-brand">{job.title}</Link></h2>
            {job.isSponsored && <Badge variant="warning">Sponsored</Badge>}{match && <MatchBadge match={match} />}</div>
          <p className="mt-0.5 text-sm text-ink-soft">{company}</p>
        </div>
        <Link href={`/job/${job._id}`} aria-label={`View details for ${job.title}`} className={buttonVariants({ size: "sm", className: "max-sm:hidden" })}>View job</Link>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
        <Fact icon={MapPin}>{job.location}</Fact><Fact icon={Laptop}>{jobWord(job.locationType)}</Fact><Fact icon={Briefcase}>{jobWord(job.type)}</Fact>
        <Fact icon={CircleDollarSign}><span className="font-medium text-ink">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</span></Fact>
        <Fact icon={Users}>{job.positions} {job.positions === 1 ? "opening" : "openings"}</Fact>
      </ul>
      {job.bannerUrl && <img src={job.bannerUrl} alt={`Banner for ${job.title}`} loading="lazy" className="mt-4 h-36 w-full rounded-xl object-cover" />}
      <p className="mt-4 text-sm leading-6 text-ink-soft">{isExpanded ? job.description : truncate(job.description, 150)}
        {shouldTruncate(job.description, 150) && <button type="button" aria-expanded={isExpanded} onClick={() => setIsExpanded(!isExpanded)} className="ml-2 font-semibold text-brand hover:underline">{isExpanded ? "Show less" : "Show more"}</button>}</p>
      {job.skills?.length > 0 && <ul aria-label="Skills" className="mt-4 flex flex-wrap gap-1.5">{job.skills.slice(0, 5).map((skill) => <li key={skill}><Badge variant="secondary">{skill}</Badge></li>)}{job.skills.length > 5 && <li><Badge variant="secondary">+{job.skills.length - 5}</Badge></li>}</ul>}
      <p className="mt-5 flex flex-wrap justify-between gap-2 border-t border-line pt-4 text-sm text-ink-soft"><span>Posted {timeAgo(job.postedAt || job.createdAt)}</span><span className={isExpiringSoon ? "font-medium text-destructive" : ""}>Apply by {deadlineDate}{isExpiringSoon && ", closing soon"}</span></p>
    </article>
  );
});
JobCard.displayName = "JobCard";

// ─── Empty State ──────────────────────────────────────────────────────────────

const NoJobs = ({ filtered, onReset }: { filtered: boolean; onReset: () => void }) => (
  <EmptyState title="No jobs found" description={filtered ? "No open job matches everything you chose. Remove a filter to see more." : "There are no open jobs right now. Please check again soon."}>
    {filtered && <Button onClick={onReset}>Clear all filters</Button>}</EmptyState>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

const Jobs = () => {
  const searchParams = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const search = useMemo(() => readSearch(searchParams), [searchParams]);

  // Only the address is changed here; the page then follows it. The live address is read so that quick clicks add up.
  const update = useCallback((change: SearchChange) => {
    const next = searchPath(changeSearch(readSearch(new URLSearchParams(window.location.search)), change));
    if (next !== window.location.pathname + window.location.search) window.history.pushState(null, "", next);
  }, []);
  const reset = useCallback(() => window.history.pushState(null, "", "/job"), []);

  const { data: searchJobsData, isFetching, isError, refetch } = useSearchJobsQuery(searchRequest(search));
  const apiJobs: ApiJob[] = useMemo(() => (searchJobsData as any)?.data?.jobs ?? [], [searchJobsData]);
  const { totalJobs = 0, totalPages = 0 } = searchJobsData?.data?.pagination ?? {};
  const facets = searchJobsData?.data?.facets;

  // An old link may name a page that no longer exists.
  useEffect(() => {
    if (!isFetching && !isError && totalPages > 0 && search.page > totalPages)
      window.history.replaceState(null, "", searchPath({ ...search, page: totalPages }));
  }, [isError, isFetching, search, totalPages]);

  const { user, isAuthenticated } = useAuth();
  const jobIds = apiJobs.map((job) => job._id).slice(0, 50);
  const { data: matchData } = useGetJobMatchesQuery(jobIds, { skip: !isAuthenticated || user?.role !== "seeker" || !jobIds.length, refetchOnMountOrArgChange: true });

  const category = jobCategories.find(({ id }) => id === search.category);
  const subcategory = category?.subcategories.find(({ id }) => id === search.subcategory);
  const active = activeFilters(search, category?.name, subcategory?.name);

  const changePage = useCallback((page: number) => {
    update({ page });
    document.querySelector(".job-listings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [update]);

  return (
    <PublicPage className="bg-canvas">
        <SearchSection search={search} onChange={update} />

        <section className="py-8">
          <div className="jh-container">
            <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
              <aside className="filters-section flex-shrink-0 lg:w-80" aria-label="Job filters">
                <button type="button" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white text-sm font-semibold text-ink lg:hidden">
                  <SlidersHorizontal size={16} aria-hidden="true" /> {showFilters ? "Hide filters" : `Filters${active.length ? ` (${active.length})` : ""}`}
                </button>
                <div className={`space-y-5 max-lg:mt-4 ${showFilters ? "" : "max-lg:hidden"}`}>
                  <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                    <JobFilters search={search} facets={facets} onChange={update} onReset={reset} canReset={active.length > 0} />
                  </div>

                </div>
              </aside>

              {/* Job Listings */}
              <div className="job-listings min-w-0 flex-1 scroll-mt-20">
                <div className="mb-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="mb-1 text-3xl font-semibold tracking-tight text-ink">
                        {category ? `${category.name} jobs` : "Open jobs"}
                        {subcategory && <span className="ml-2 text-base font-semibold text-ink-soft">/ {subcategory.name}</span>}
                      </h1>
                      <p aria-live="polite" className="text-sm font-medium text-ink-soft">
                        {isFetching ? "Loading…" : isError ? "Jobs could not be loaded" : showingText(search.page, apiJobs.length, totalJobs)}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-medium text-ink-soft">Sort by
                      <select value={search.sort} onChange={(event) => update({ sort: event.target.value })}
                        className="rounded-control border border-line-strong bg-white px-3 py-2 text-sm text-ink">
                        {SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                      </select>
                    </label>
                  </div>
                  {active.length > 0 && (
                    <ul aria-label="Active filters" className="mt-4 flex flex-wrap gap-2">
                      {active.map(({ key, label, remove }) => (
                        <li key={key}>
                          <button type="button" onClick={() => update(remove)} aria-label={`Remove filter ${label}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                            {label} <X size={12} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                      <li><button type="button" onClick={reset} className="px-2 py-1 text-xs font-semibold text-brand underline">Clear all</button></li>
                    </ul>
                  )}
                </div>

                {isFetching && <TableLoading rows={5} />}

                {!isFetching && isError && (
                  <ErrorState description="Job listings could not be loaded. Check your connection and try again." onRetry={() => void refetch()} />
                )}

                {!isFetching && !isError && apiJobs.length > 0 && (
                  <div className="space-y-4">
                    {apiJobs.map((job) => (
                      <JobCard key={job._id} job={job} match={matchData?.matches[job._id]} />
                    ))}
                  </div>
                )}

                {!isFetching && !isError && apiJobs.length === 0 && <NoJobs filtered={active.length > 0} onReset={reset} />}

                {!isFetching && !isError && totalPages > 1 && (
                  <div className="mt-8">
                    <Pagination currentPage={search.page} totalPages={totalPages} totalJobs={totalJobs} pageSize={PAGE_SIZE} onPageChange={changePage} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
    </PublicPage>
  );
};

export default Jobs;
