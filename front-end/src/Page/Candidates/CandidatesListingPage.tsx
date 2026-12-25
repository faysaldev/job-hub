"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, Clock, Laptop, MapPin, Search } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import Pager from "@/src/components/matching/Pager";
import { Fact } from "@/src/components/public/DetailHeader";
import { Mark, PageHero } from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import type { Paging } from "@/src/redux/features/matching/matchingApi";
import { useGetAllSeekersQuery } from "@/src/redux/features/seeker/seekerApi";

const FILTER_OPTIONS = {
  experienceLevel: [
    { label: "Entry level", value: "entry-level" },
    { label: "Mid level", value: "mid-level" },
    { label: "Senior level", value: "senior-level" },
    { label: "Expert", value: "expert" },
  ],
  availability: [
    { label: "Right away", value: "immediately" },
    { label: "In 1 week", value: "1-week" },
    { label: "In 2 weeks", value: "2-weeks" },
    { label: "In 1 month", value: "1-month" },
  ],
  jobType: [
    { label: "Remote", value: "remote" },
    { label: "Hybrid", value: "hybrid" },
    { label: "On-site", value: "onsite" },
  ],
};

function FilterGroup({
  title,
  options,
  active,
  onChange,
}: {
  title: string;
  options: { label: string; value: string }[];
  active: string;
  onChange: (v: string) => void;
}) {
  return (
    <div role="group" aria-label={title}><h3 className="mb-1.5 text-sm font-semibold text-ink">{title}</h3>
      {options.map(({ label, value }) => <label key={value} className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-ink-soft hover:text-ink"><Checkbox checked={active === value} onCheckedChange={() => onChange(value)} aria-label={label} />{label}</label>)}</div>
  );
}

function CandidateCard({ candidate }: { candidate: any }) {
  const skills: string[] = candidate.skills || [], name = candidate.userId?.name || "Name not shown";
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center gap-4"><Avatar name={candidate.userId?.name} src={candidate.userId?.image} /><div className="min-w-0"><h3 className="truncate text-lg font-semibold text-ink">{name}</h3>{candidate.designation && <p className="truncate text-sm text-ink-soft">{candidate.designation}</p>}</div></div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink-soft">
        {candidate.userLocation && <Fact icon={MapPin}>{candidate.userLocation}</Fact>}{candidate.totalExperience && <Fact icon={Briefcase}>{candidate.totalExperience} of experience</Fact>}
        {candidate.availability && <Fact icon={Clock}>{candidate.availability === "immediately" ? "Can start now" : `Can start in ${candidate.availability.replace("-", " ")}`}</Fact>}{candidate.jobType && <Fact icon={Laptop}><span className="capitalize">{candidate.jobType}</span></Fact>}
      </ul>
      {candidate.aboutMe && <p className="mt-4 line-clamp-2 text-sm leading-6 text-ink-soft">{candidate.aboutMe}</p>}
      {skills.length > 0 && <ul aria-label="Skills" className="mt-4 mb-6 flex flex-wrap gap-1.5">{skills.slice(0, 5).map((s) => <li key={s}><Badge variant="secondary">{s}</Badge></li>)}{skills.length > 5 && <li><Badge variant="secondary">+{skills.length - 5}</Badge></li>}</ul>}
      <Link href={`/candidates/${candidate._id}`} aria-label={`View the profile of ${name}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-auto w-full" })}>View profile</Link>
    </article>
  );
}

export default function CandidatesListingPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    experienceLevel: "",
    availability: "",
    jobType: "",
    totalExperience: "",
    location: "",
  });
  const [page, setPage] = useState(1);

  const { data: seekersData, isLoading, isFetching, isError, refetch } = useGetAllSeekersQuery({
    page, limit: 12,
    search: searchQuery,
    ...filters,
  });
  const seekers = seekersData?.data?.seekers || [];


  const handleFilterChange = (key: string, value: string) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key as keyof typeof prev] === value ? "" : value,
    }));
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({
      experienceLevel: "",
      availability: "",
      jobType: "",
      totalExperience: "",
      location: "",
    });
    setSearchQuery("");
    setSearchInput("");
  };

  const chosen = !!searchQuery || Object.values(filters).some(Boolean);
  const search = (event: React.FormEvent) => { event.preventDefault(); setSearchQuery(searchInput.trim()); setPage(1); };
  return (
    <div className="bg-canvas">
      <PageHero title={<>Find <Mark>people</Mark> open to work</>}>Profiles from people who chose to be found. Search by name, role or skill.</PageHero>
      <div role="region" aria-label="Candidate search results" id="candidate-results" className="jh-container scroll-mt-20 pb-20">
        <form role="search" onSubmit={search} className="jh-search relative z-10 mx-auto -mt-14 flex max-w-2xl items-center gap-2 rounded-(--jh-button-radius) border border-line bg-white p-2 shadow-lg">
          <Search aria-hidden="true" className="ml-3 size-4 shrink-0 text-ink-soft" /><input className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-ink-soft" type="search" aria-label="Search candidates" placeholder="Name, role or skill" maxLength={120} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} /><Button type="submit">Search</Button></form>
        <div className="mt-12 grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-semibold text-ink">Filters</h2><Button variant="ghost" size="sm" className="-mr-3" disabled={!chosen} onClick={clearFilters}>Clear</Button></div>
              <div className="mt-3 grid gap-6 sm:grid-cols-3 lg:grid-cols-1">
                <FilterGroup title="Experience" options={FILTER_OPTIONS.experienceLevel} active={filters.experienceLevel} onChange={(v) => handleFilterChange("experienceLevel", v)} />
                <FilterGroup title="Can start" options={FILTER_OPTIONS.availability} active={filters.availability} onChange={(v) => handleFilterChange("availability", v)} />
                <FilterGroup title="Workplace" options={FILTER_OPTIONS.jobType} active={filters.jobType} onChange={(v) => handleFilterChange("jobType", v)} /></div></div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm max-lg:hidden"><h2 className="font-semibold text-ink">Hiring for a role?</h2><p className="mt-2 text-sm leading-6 text-ink-soft">Post the job and let people come to you as well.</p><Link href="/employers" className={buttonVariants({ size: "sm", className: "mt-4" })}>For employers</Link></div>
          </aside>
          <div className="min-w-0">
            {isLoading ? <div className="grid gap-5 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-60" />)}</div>
              : isError ? <ErrorState description="Candidate profiles could not be loaded." onRetry={() => void refetch()} />
                : seekers.length > 0 ? <><div className={`grid gap-5 md:grid-cols-2 ${isFetching ? "opacity-70" : ""}`}>{seekers.map((s: any, index: number) => <div key={s._id} className="jh-rise" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}><CandidateCard candidate={s} /></div>)}</div>
                  <div className="mt-6"><Pager pagination={(seekersData?.data as { pagination?: Paging } | undefined)?.pagination} busy={isFetching} onPage={(next) => { setPage(next); document.getElementById("candidate-results")?.scrollIntoView(); }} /></div></>
                  : <EmptyState title="No candidates found" description="Try another word or fewer filters.">{chosen && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}</EmptyState>}
          </div>
        </div>
      </div>
    </div>
  );
}
