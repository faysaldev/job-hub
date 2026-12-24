/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/src/components/common/Header";
import Link from "next/link";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import Footer from "@/src/components/common/Footer";
import SearchSection from "@/src/components/jobs/SearchSection";
import JobFilters from "@/src/components/jobs/JobFilters";
import Pagination from "@/src/components/jobs/Pagination";
import { PAGE_SIZE, SORTS, activeFilters, changeSearch, readSearch, searchPath, searchRequest, showingText, type SearchChange } from "@/src/lib/jobSearch";
import { Card } from "@/src/components/ui/card";
import {
  Briefcase,
  Sparkles,
  Target,
  Clock,
  MapPin,
  DollarSign,
  Users,
  Building2,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import gsap from "gsap";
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

const TYPE_COLORS: Record<string, string> = {
  "full-time": "bg-[#163B5C]/10 text-[#163B5C] border-[#163B5C]/10",
  "part-time": "bg-[#516C83]/10 text-[#163B5C] border-[#516C83]/10",
  contract: "bg-[#E1E8EF]/70 text-[#163B5C] border-[#163B5C]/10",
  freelance: "bg-white text-[#163B5C] border-[#163B5C]/10",
  internship: "bg-[#163B5C]/5 text-[#516C83] border-[#163B5C]/10",
};

const LOCATION_COLORS: Record<string, string> = {
  remote: "bg-emerald-50 text-emerald-700 border-emerald-100",
  hybrid: "bg-[#E1E8EF]/70 text-[#163B5C] border-[#163B5C]/10",
  onsite: "bg-white text-[#516C83] border-[#163B5C]/10",
};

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

  return (
    <article
      className="job-card-item group relative overflow-hidden rounded-3xl border border-[#163B5C]/10 bg-white/90 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#163B5C]/25 hover:shadow-2xl hover:shadow-[#163B5C]/10"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#163B5C] to-[#516C83] scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />

      <div className="p-5 sm:p-6">
        <div className="flex gap-4 items-start">
          <div className="flex-shrink-0">
            {job.company?.companyLogo ? (
              <img
                src={job.company.companyLogo}
                alt={job.company.companyName}
                className="h-14 w-14 rounded-2xl border border-[#163B5C]/10 object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#163B5C] to-[#516C83] shadow-sm">
                <Building2 className="h-7 w-7 text-white" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-black tracking-tight text-[#163B5C] transition-colors group-hover:text-[#516C83]">
                  <Link href={`/job/${job._id}`} className="rounded outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#163B5C]">{job.title}</Link>
                </h3>
                {job.isSponsored && <span className="mt-1 inline-flex rounded border border-[#bed2e4] bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#214b6b]">Sponsored</span>}
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#516C83]">
                  <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                  {job.company?.companyName || "Unknown Company"}
                </p>
              </div>

              <Link href={`/job/${job._id}`} aria-label={`View details for ${job.title}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E1E8EF]/50 text-[#516C83] transition hover:bg-[#163B5C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163B5C]">
                <ChevronRight className="h-5 w-5" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              {match && <MatchBadge match={match} />}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold capitalize ${TYPE_COLORS[job.type] || "bg-white text-[#163B5C] border-[#163B5C]/10"}`}
              >
                <Briefcase className="h-3 w-3" />
                {job.type.replace("-", " ")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold capitalize ${LOCATION_COLORS[job.locationType] || "bg-white text-[#516C83] border-[#163B5C]/10"}`}
              >
                <MapPin className="h-3 w-3" />
                {job.locationType}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#163B5C]/10 bg-[#163B5C]/5 px-3 py-1 text-xs font-bold text-[#163B5C]">
                <DollarSign className="h-3 w-3" />
                {formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E1E8EF]/55 px-3 py-1 text-xs font-semibold text-[#516C83]">
                <Users className="h-3 w-3" />
                {job.positions} {job.positions === 1 ? "opening" : "openings"}
              </span>
            </div>

            <div className="mt-3">
              <p className="text-sm text-[#516C83] leading-relaxed inline">
                {isExpanded ? job.description : truncate(job.description, 150)}
              </p>
              {shouldTruncate(job.description, 150) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                  }}
                  className="ml-2 text-[#163B5C] font-semibold hover:text-[#516C83] transition-colors text-xs underline-offset-4 hover:underline"
                >
                  {isExpanded ? "Show Less" : "See More"}
                </button>
              )}
            </div>

            {/* Location text */}
            <p className="mt-3 flex items-center gap-1 text-xs font-medium text-[#516C83]/80">
              <MapPin className="h-3 w-3 flex-shrink-0" />
              {job.location}
            </p>

            {/* Skills */}
            {job.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {job.skills.slice(0, 4).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-[#163B5C]/10 bg-[#163B5C]/5 px-2.5 py-1 text-xs font-semibold text-[#163B5C]"
                  >
                    {skill}
                  </span>
                ))}
                {job.skills.length > 4 && (
                  <span className="rounded-full bg-[#E1E8EF]/70 px-2.5 py-1 text-xs font-semibold text-[#516C83]">
                    +{job.skills.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {job.bannerUrl && <img src={job.bannerUrl} alt={`Banner for ${job.title}`} loading="lazy" className="mt-4 h-36 w-full rounded-xl object-cover" />}

        {/* Footer row */}
        <div className="mt-5 flex flex-col gap-2 border-t border-[#E1E8EF]/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-1 text-xs font-semibold text-[#516C83]/70">
            <Clock className="h-3 w-3" />
            Posted {timeAgo(job.postedAt || job.createdAt)}
          </span>
          <span
            className={`flex items-center gap-1 text-xs font-semibold ${isExpiringSoon ? "text-red-500" : "text-[#516C83]/70"}`}
          >
            <Clock className="h-3 w-3" />
            Deadline: {deadlineDate}
            {isExpiringSoon && " soon"}
          </span>
        </div>
      </div>
    </article>
  );
});
JobCard.displayName = "JobCard";

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ filtered, onReset }: { filtered: boolean; onReset: () => void }) => (
  <Card className="rounded-3xl border border-dashed border-[#163B5C]/20 bg-white/80 p-12 text-center shadow-sm">
    <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#163B5C]/10">
      <Briefcase className="h-8 w-8 text-[#163B5C]" />
    </div>
    <h2 className="mb-2 text-2xl font-black text-[#163B5C]">No jobs found</h2>
    <p className="mx-auto max-w-md text-[#516C83]">
      {filtered ? "No open job matches everything you chose. Remove a filter to see more." : "There are no open jobs right now. Please check again soon."}
    </p>
    {filtered && <button type="button" onClick={onReset} className="mx-auto mt-5 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800">Clear all filters</button>}
  </Card>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

const Jobs = () => {
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".job-card-item",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: "power2.out" },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [apiJobs]);

  return (
    <div ref={containerRef} className="min-h-screen flex flex-col jobhub-page-bg">
      <Header />
      <main id="main-content" className="flex-1 w-full">
        <SearchSection search={search} onChange={update} />

        <section className="py-8 md:py-12">
          <div className="container mx-auto px-4">
            <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
              <aside className="filters-section flex-shrink-0 lg:w-80" aria-label="Job filters">
                <button type="button" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#111827] lg:hidden">
                  <SlidersHorizontal size={16} aria-hidden="true" /> {showFilters ? "Hide filters" : `Filters${active.length ? ` (${active.length})` : ""}`}
                </button>
                <div className={`space-y-5 max-lg:mt-4 ${showFilters ? "" : "max-lg:hidden"}`}>
                  <div className="rounded-3xl border border-[#163B5C]/10 bg-white p-5 shadow-sm">
                    <JobFilters search={search} facets={facets} onChange={update} onReset={reset} canReset={active.length > 0} />
                  </div>

                  {/* Tips */}
                  <Card className="overflow-hidden rounded-3xl border-none bg-gradient-to-br from-[#163B5C] to-[#516C83] p-5 text-white shadow-xl shadow-[#163B5C]/15">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="font-black">Job Search Tips</h3>
                    </div>
                    <ul className="space-y-2 text-sm text-white/90">
                      <li className="flex items-start gap-2">
                        <Target className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        Use specific keywords for better results
                      </li>
                      <li className="flex items-start gap-2">
                        <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        Apply early — fresh jobs get more attention
                      </li>
                    </ul>
                  </Card>
                </div>
              </aside>

              {/* Job Listings */}
              <div className="job-listings min-w-0 flex-1 scroll-mt-20">
                <Card className="mb-6 overflow-hidden rounded-3xl border border-[#163B5C]/10 bg-white/90 p-5 shadow-sm backdrop-blur">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="mb-1 text-2xl font-black tracking-tight text-neutral-900">
                        {category ? `${category.name} jobs` : "Open jobs"}
                        {subcategory && <span className="ml-2 text-base font-semibold text-[#516C83]">/ {subcategory.name}</span>}
                      </h1>
                      <p aria-live="polite" className="text-sm font-medium text-[#516C83]">
                        {isFetching ? "Loading…" : isError ? "Jobs could not be loaded" : showingText(search.page, apiJobs.length, totalJobs)}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-medium text-[#516C83]">Sort by
                      <select value={search.sort} onChange={(event) => update({ sort: event.target.value })}
                        className="rounded-lg border border-[#d0d5dd] bg-white px-2 py-2 text-sm text-[#111827]">
                        {SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                      </select>
                    </label>
                  </div>
                  {active.length > 0 && (
                    <ul aria-label="Active filters" className="mt-4 flex flex-wrap gap-2">
                      {active.map(({ key, label, remove }) => (
                        <li key={key}>
                          <button type="button" onClick={() => update(remove)} aria-label={`Remove filter ${label}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#163B5C]/15 bg-[#163B5C]/5 px-3 py-1 text-xs font-semibold text-[#163B5C] hover:bg-[#163B5C]/10">
                            {label} <X size={12} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                      <li><button type="button" onClick={reset} className="px-2 py-1 text-xs font-semibold text-[#0369a1] underline">Clear all</button></li>
                    </ul>
                  )}
                </Card>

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

                {!isFetching && !isError && apiJobs.length === 0 && <EmptyState filtered={active.length > 0} onReset={reset} />}

                {!isFetching && !isError && totalPages > 1 && (
                  <div className="mt-8">
                    <Pagination currentPage={search.page} totalPages={totalPages} totalJobs={totalJobs} pageSize={PAGE_SIZE} onPageChange={changePage} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Jobs;
