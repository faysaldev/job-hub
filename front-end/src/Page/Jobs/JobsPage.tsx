/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { NativeSelect } from "@/src/components/ui/native-select";
import { useState, useEffect, useCallback, useMemo, memo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Briefcase, ChartNoAxesColumn, Check, Eye, Laptop, MapPin, SlidersHorizontal, X } from "lucide-react";
import { AgoText } from "@/src/components/common/DateText";
import Picture from "@/src/components/common/Picture";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { Scene } from "@/src/components/home/art";
import AlertButton from "@/src/components/jobs/AlertButton";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import SearchSection from "@/src/components/jobs/SearchSection";
import JobFilters from "@/src/components/jobs/JobFilters";
import Pagination from "@/src/components/jobs/Pagination";
import { Fact } from "@/src/components/public/DetailHeader";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { closingText, daysLeft, formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import { PAGE_SIZE, SORTS, activeFilters, changeSearch, readSearch, searchPath, searchRequest, showingText, type SearchChange } from "@/src/lib/jobSearch";
import { useAuth } from "@/src/hooks/useAuth";
import MatchBadge from "@/src/components/matching/MatchBadge";
import type { Match } from "@/src/lib/match";
import { useGetJobMatchesQuery } from "@/src/redux/features/matching/matchingApi";
import { useSearchJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetAppliedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { jobCategories } from "@/src/lib/jobCategories";

// Panels load when they are first opened.
const FilterSheet = dynamic(() => import("@/src/components/jobs/FilterSheet"));
const JobQuickLook = dynamic(() => import("@/src/components/jobs/JobQuickLook"));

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

// ─── Job Card ─────────────────────────────────────────────────────────────────

/** The title link covers the card, so a click anywhere opens the job. The buttons lie above it. */
const JobCard = memo(({ job, match, applied, onLook }: { job: ApiJob; match?: Match | null; applied: boolean; onLook: (id: string) => void }) => {
  const days = useMemo(() => daysLeft(job.applicationDeadline), [job.applicationDeadline]);
  const company = job.company?.companyName || "Company name not given", soon = days !== null && days <= 7;
  return (
    <article className="jh-rise group relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg">
      {job.bannerUrl && <Picture src={job.bannerUrl} alt="" width={1200} height={400} sizes="(min-width: 1280px) 860px, 100vw" className="h-28 w-full object-cover" />}
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <CompanyLogo name={company} src={job.company?.companyLogo} className="size-13" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-tight text-ink"><Link href={`/job/${job._id}`} className="after:absolute after:inset-0 group-hover:text-brand">{job.title}</Link></h2>
            <p className="mt-0.5 text-sm text-ink-soft">{job.company?._id ? <Link href={`/company/${job.company._id}`} className="relative z-1 hover:text-brand hover:underline">{company}</Link> : company}</p>
          </div>
          <SaveJobButton icon jobId={job._id} title={job.title} className="relative z-1" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><p className="text-lg font-semibold tracking-tight text-ink">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</p>
          {applied && <Badge variant="success"><Check />Applied</Badge>}{match && <MatchBadge match={match} />}{job.isSponsored && <Badge variant="warning">Sponsored</Badge>}</div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
          <Fact icon={MapPin}>{job.location}</Fact><Fact icon={Laptop}>{jobWord(job.locationType)}</Fact><Fact icon={Briefcase}>{jobWord(job.type)}</Fact><Fact icon={ChartNoAxesColumn}>{jobWord(job.experienceLevel)} level</Fact>
        </ul>
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-ink-soft">{job.description}</p>
        {job.skills?.length > 0 && <ul aria-label="Skills" className="mt-4 flex flex-wrap gap-1.5">{job.skills.slice(0, 5).map((skill) => <li key={skill}><Badge variant="secondary">{skill}</Badge></li>)}{job.skills.length > 5 && <li><Badge variant="secondary">+{job.skills.length - 5}</Badge></li>}</ul>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><p className="text-sm text-ink-soft">Posted <AgoText value={job.postedAt || job.createdAt} />{days !== null && <span className={soon ? "font-medium text-destructive" : ""}> · {closingText(days)}</span>}</p>
          <div className="relative z-1 flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => onLook(job._id)} aria-label={`Quick look at ${job.title}`}><Eye />Quick look</Button>
            <Link href={`/job/${job._id}`} aria-label={`View details for ${job.title}`} className={buttonVariants({ size: "sm" })}>View job</Link></div></div>
      </div>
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

/** The first answer, read on the server. `key` says for which search. */
export interface FirstJobs { key: string; data: unknown }

const Jobs = ({ first }: { first?: FirstJobs }) => {
  const searchParams = useSearchParams();
  const [showFilters, setShowFilters] = useState(false), [look, setLook] = useState("");
  const search = useMemo(() => readSearch(searchParams), [searchParams]);

  // Only the address is changed here; the page then follows it. The live address is read so that quick clicks add up.
  const update = useCallback((change: SearchChange) => {
    const next = searchPath(changeSearch(readSearch(new URLSearchParams(window.location.search)), change));
    if (next !== window.location.pathname + window.location.search) window.history.pushState(null, "", next);
  }, []);
  const reset = useCallback(() => window.history.pushState(null, "", "/job"), []);

  // Newer data replaces the server's answer quietly; the loading rows are only for a search nobody has seen yet.
  const { currentData, isFetching: fetching, isError: failed, refetch } = useSearchJobsQuery(searchRequest(search));
  const searchJobsData = currentData ?? (first?.key === searchPath(search) ? { data: first.data } as NonNullable<typeof currentData> : undefined);
  const isFetching = fetching && !searchJobsData, isError = failed && !searchJobsData;
  const apiJobs: ApiJob[] = useMemo(() => (searchJobsData as any)?.data?.jobs ?? [], [searchJobsData]);
  const { totalJobs = 0, totalPages = 0 } = searchJobsData?.data?.pagination ?? {};
  const facets = searchJobsData?.data?.facets;

  // An old link may name a page that no longer exists.
  useEffect(() => {
    if (!isFetching && !isError && totalPages > 0 && search.page > totalPages)
      window.history.replaceState(null, "", searchPath({ ...search, page: totalPages }));
  }, [isError, isFetching, search, totalPages]);

  const { user, isAuthenticated } = useAuth();
  const { data: appliedIds = [] } = useGetAppliedJobIdsQuery(undefined, { skip: !isAuthenticated });
  const jobIds = apiJobs.map((job) => job._id).slice(0, 50);
  const { data: matchData } = useGetJobMatchesQuery(jobIds, { skip: !isAuthenticated || user?.role !== "seeker" || !jobIds.length, refetchOnMountOrArgChange: true });

  const category = jobCategories.find(({ id }) => id === search.category);
  const subcategory = category?.subcategories.find(({ id }) => id === search.subcategory);
  const active = activeFilters(search, category?.name, subcategory?.name);

  const changePage = useCallback((page: number) => {
    update({ page });
    document.querySelector(".job-listings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [update]);

  const noun = totalJobs === 1 ? "job" : "jobs";
  const filters = <JobFilters search={search} facets={facets} onChange={update} onReset={reset} canReset={active.length > 0} />;
  return (
    <PublicPage className="bg-canvas">
      <section className="border-b border-line bg-white pt-8 pb-8 sm:pt-10" aria-label="Search jobs"><div className="jh-container">
        <div className="flex items-end justify-between gap-8"><div className="pb-6">
          <h1 className="text-4xl font-semibold tracking-tight text-ink">{subcategory ? `${subcategory.name} jobs` : category ? `${category.name} jobs` : "Find your next job"}</h1>
          <p className="mt-2 text-ink-soft">Every job shows its pay, and how long you have left to apply.</p></div>
          <Scene name={search.category || search.work || "remote"} className="hidden h-28 w-48 shrink-0 md:block" /></div>
        <SearchSection search={search} onChange={update} />
      </div></section>

      <div className="jh-container grid items-start gap-8 py-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside aria-label="Job filters" className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-5 shadow-sm lg:block">{filters}</aside>

        <div className="job-listings min-w-0 scroll-mt-20">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <p aria-live="polite" className="mr-auto text-lg font-semibold text-ink max-sm:w-full">{isFetching ? "Loading…" : isError ? "Jobs could not be loaded" : showingText(search.page, apiJobs.length, totalJobs)}</p>
            <Button type="button" variant="outline" className="lg:hidden" onClick={() => setShowFilters(true)}><SlidersHorizontal />Filters{active.length > 0 && ` (${active.length})`}</Button>
            <AlertButton search={search} name={[search.q, category?.name, search.location].filter(Boolean).join(", ")} />
            <NativeSelect aria-label="Sort by" className="h-10 w-auto rounded-(--jh-button-radius)" value={search.sort} onChange={(event) => update({ sort: event.target.value })}>{SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</NativeSelect>
          </div>
          {active.length > 0 && (
            <ul aria-label="Active filters" className="mb-5 flex flex-wrap items-center gap-2">
              {active.map(({ key, label, remove }) => <li key={key}><button type="button" onClick={() => update(remove)} aria-label={`Remove filter ${label}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-100">{label}<X className="size-3.5" aria-hidden="true" /></button></li>)}
              <li><button type="button" onClick={reset} className="px-2 text-sm font-semibold text-brand hover:underline">Clear all</button></li>
            </ul>)}

          {isFetching && <TableLoading rows={5} />}
          {!isFetching && isError && <ErrorState description="Job listings could not be loaded. Check your connection and try again." onRetry={() => void refetch()} />}
          {!isFetching && !isError && apiJobs.length > 0 && <div className="space-y-4">{apiJobs.map((job) => <JobCard key={job._id} job={job} match={matchData?.matches[job._id]} applied={appliedIds.includes(job._id)} onLook={setLook} />)}</div>}
          {!isFetching && !isError && apiJobs.length === 0 && <NoJobs filtered={active.length > 0} onReset={reset} />}
          {!isFetching && !isError && totalPages > 1 && <div className="mt-8"><Pagination currentPage={search.page} totalPages={totalPages} totalJobs={totalJobs} pageSize={PAGE_SIZE} onPageChange={changePage} /></div>}
        </div>
      </div>
      {showFilters && <FilterSheet onClose={() => setShowFilters(false)} label={isFetching ? "Loading…" : `Show ${totalJobs} ${noun}`}>{filters}</FilterSheet>}
      {look && <JobQuickLook jobId={look} onClose={() => setLook("")} />}
    </PublicPage>
  );
};

export default Jobs;
