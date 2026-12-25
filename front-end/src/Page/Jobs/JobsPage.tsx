"use client";

import { useState, useCallback, useEffect, useMemo, useRef, memo } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { SlidersHorizontal, X } from "lucide-react";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import AlertButton from "@/src/components/jobs/AlertButton";
import JobFilters from "@/src/components/jobs/JobFilters";
import JobRow, { type RowJob } from "@/src/components/jobs/JobRow";
import SearchSection from "@/src/components/jobs/SearchSection";
import MatchBadge from "@/src/components/matching/MatchBadge";
import PublicPage from "@/src/components/public/PublicPage";
import { Rows } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useAuth } from "@/src/hooks/useAuth";
import { jobCategories } from "@/src/lib/jobCategories";
import { PAGE_SIZE, SORTS, activeFilters, changeSearch, matchText, readSearch, searchPath, searchRequest, type JobSearch, type SearchChange } from "@/src/lib/jobSearch";
import { useGetAppliedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { useSearchJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetJobMatchesQuery } from "@/src/redux/features/matching/matchingApi";

const FilterSheet = dynamic(() => import("@/src/components/jobs/FilterSheet")); // Loads when it is first opened.

type ListedJob = RowJob & { company?: { _id: string; companyName?: string; companyLogo?: string } };
const jobsOf = (answer: unknown) => ((answer as { data?: { jobs?: ListedJob[] } } | undefined)?.data?.jobs ?? []);

/** Up to one page of jobs, with what a signed-in job seeker wants to know about each. */
const JobItems = memo(({ jobs }: { jobs: ListedJob[] }) => {
  const { user, isAuthenticated } = useAuth(), ids = jobs.map((job) => job._id);
  const { data: applied = [] } = useGetAppliedJobIdsQuery(undefined, { skip: !isAuthenticated });
  const { data: found } = useGetJobMatchesQuery(ids, { skip: !isAuthenticated || user?.role !== "seeker" || !ids.length, refetchOnMountOrArgChange: true });
  return <>{jobs.map((job) => { const match = found?.matches[job._id]; return (
    <li key={job._id}><JobRow level="h2" job={job} company={job.company?.companyName || "Company name not given"} logo={job.company?.companyLogo} applied={applied.includes(job._id)} extra={match && <MatchBadge match={match} />} /></li>); })}</>;
});
JobItems.displayName = "JobItems";

/** A further part of the list, below the ones already on screen. */
function MoreJobs({ search, page }: { search: JobSearch; page: number }) {
  const { currentData, isError, refetch } = useSearchJobsQuery(searchRequest({ ...search, page }));
  if (currentData) return <JobItems jobs={jobsOf(currentData)} />;
  return <li>{isError ? <ErrorState description="These jobs could not be loaded." onRetry={() => void refetch()} /> : <TableLoading rows={3} />}</li>;
}

/** The first answer, read on the server. `key` says for which search. */
export interface FirstJobs { key: string; data: unknown }

const Jobs = ({ first }: { first?: FirstJobs }) => {
  const searchParams = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const search = useMemo(() => readSearch(searchParams), [searchParams]);
  const start = useMemo(() => ({ ...search, page: 1 }), [search]);

  // Only the address is changed here; the page then follows it. The live address is read so that quick clicks add up.
  const update = useCallback((change: SearchChange) => {
    const next = searchPath(changeSearch(readSearch(new URLSearchParams(window.location.search)), change));
    if (next !== window.location.pathname + window.location.search) window.history.pushState(null, "", next);
  }, []);
  const reset = useCallback(() => window.history.pushState(null, "", "/job"), []);

  // Newer data replaces the server's answer quietly; the loading rows are only for a search nobody has seen yet.
  const { currentData, isFetching: fetching, isError: failed, refetch } = useSearchJobsQuery(searchRequest(start));
  const searchJobsData = currentData ?? (first?.key === searchPath(start) ? { data: first.data } as NonNullable<typeof currentData> : undefined);
  const isFetching = fetching && !searchJobsData, isError = failed && !searchJobsData;
  const jobs = useMemo(() => jobsOf(searchJobsData), [searchJobsData]);
  const { totalJobs = 0, totalPages = 0 } = searchJobsData?.data?.pagination ?? {};
  const facets = searchJobsData?.data?.facets;
  const shown = Math.max(1, Math.min(search.page, totalPages)), left = totalJobs - shown * PAGE_SIZE;

  // The button leaves when the last jobs arrive, so the keyboard goes on from the list.
  const list = useRef<HTMLDivElement>(null), asked = useRef(false);
  useEffect(() => { if (asked.current && left <= 0) list.current?.focus({ preventScroll: true }); asked.current = false; }, [left]);

  const category = jobCategories.find(({ id }) => id === search.category);
  const subcategory = category?.subcategories.find(({ id }) => id === search.subcategory);
  const active = activeFilters(search, category?.name, subcategory?.name);
  const filters = <JobFilters search={search} facets={facets} onChange={update} />;
  return (
    <PublicPage className="bg-canvas">
      <section className="border-b border-line bg-white pt-9 pb-8" aria-label="Search jobs"><div className="jh-container flex flex-col gap-5">
        <h1 className="text-page font-bold tracking-[-.025em] text-ink sm:text-title">{subcategory ? `${subcategory.name} jobs` : category ? `${category.name} jobs` : "Find jobs"}</h1>
        <SearchSection search={search} onChange={update} />
      </div></section>

      <div className="jh-container grid items-start gap-6 pt-8 pb-18 lg:grid-cols-[288px_minmax(0,1fr)]">
        <aside aria-label="Job filters" className="hidden rounded-2xl border border-line bg-white p-6 shadow-sm lg:block">
          <div className="mb-5.5 flex items-center justify-between"><h2 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">Filters</h2><button type="button" onClick={reset} disabled={!active.length} className="cursor-pointer text-sm font-bold text-brand-700 hover:underline disabled:cursor-default disabled:text-gray-500 disabled:no-underline">Clear all</button></div>{filters}</aside>

        <div ref={list} tabIndex={-1} className="flex min-w-0 flex-col gap-4.5 outline-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div aria-live="polite"><p className="text-lg leading-snug font-bold text-ink">{isFetching ? "Loading…" : isError ? "Jobs could not be loaded" : matchText(totalJobs)}</p>
              {active.length > 0 && <p className="text-note text-ink-soft">{active.slice(0, 3).map(({ label }) => label).join(", ")}{active.length > 3 && ` and ${active.length - 3} more`}</p>}</div>
            <div className="flex flex-wrap items-center gap-2.5"><Button type="button" variant="outline" className="lg:hidden" onClick={() => setShowFilters(true)}><SlidersHorizontal />Filters{active.length > 0 && ` (${active.length})`}</Button>
              <AlertButton search={search} name={[search.q, category?.name, search.location].filter(Boolean).join(", ")} />
              <NativeSelect aria-label="Sort by" className="w-auto" value={search.sort} onChange={(event) => update({ sort: event.target.value })}>{SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</NativeSelect></div>
          </div>
          {active.length > 0 && <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
            {active.map(({ key, label, remove }) => <li key={key}><button type="button" onClick={() => update(remove)} aria-label={`Remove filter ${label}`} className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-brand-200 bg-brand-100 px-3 text-note font-bold text-brand-700 transition-colors hover:border-brand-300">{label}<X className="size-3.5" aria-hidden="true" /></button></li>)}
          </ul>}

          {isFetching && <TableLoading rows={5} />}
          {isError && <ErrorState description="Job listings could not be loaded. Check your connection and try again." onRetry={() => void refetch()} />}
          {!isFetching && !isError && !jobs.length && <EmptyState title="No jobs found" description={active.length ? "No open job matches everything you chose. Remove a filter to see more." : "There are no open jobs right now. Please check again soon."}>{active.length > 0 && <Button onClick={reset}>Clear all filters</Button>}</EmptyState>}
          {jobs.length > 0 && <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><Rows label="Jobs" className="*:py-5.5 *:first:pt-0 *:last:pb-0"><JobItems jobs={jobs} />
            {Array.from({ length: shown - 1 }, (_, index) => <MoreJobs key={index} search={search} page={index + 2} />)}</Rows></div>}
          {left > 0 && jobs.length > 0 && <Button type="button" variant="outline" className="self-center" onClick={() => { asked.current = true; update({ page: shown + 1 }); }}>Show {Math.min(PAGE_SIZE, left)} more {Math.min(PAGE_SIZE, left) === 1 ? "job" : "jobs"}</Button>}
        </div>
      </div>
      {showFilters && <FilterSheet onClose={() => setShowFilters(false)} onReset={reset} canReset={active.length > 0} label={isFetching ? "Loading…" : `Show ${totalJobs} ${totalJobs === 1 ? "job" : "jobs"}`}>{filters}</FilterSheet>}
    </PublicPage>
  );
};

export default Jobs;
