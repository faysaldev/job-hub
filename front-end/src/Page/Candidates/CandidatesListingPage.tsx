"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Briefcase, CalendarCheck, MapPin, Search } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { FilterChoice, FilterGroup } from "@/src/components/jobs/JobFilters";
import Pager from "@/src/components/matching/Pager";
import { Facts, Intro, Tags } from "@/src/components/public/blocks";
import SearchFrame, { IconField } from "@/src/components/public/SearchFrame";
import { Button, buttonVariants } from "@/src/components/ui/button";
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
    { label: "On site", value: "onsite" },
  ],
};

const GROUPS = [["experienceLevel", "Experience"], ["availability", "Can start"], ["jobType", "Workplace"]] as const;
const startText = (value?: string) => !value ? "" : value === "immediately" ? "Right away" : `In ${value.replace("-", " ")}`;

interface Candidate { _id: string; designation?: string; userLocation?: string; totalExperience?: string; availability?: string; skills?: string[]; badges?: Array<{ skill: string }>; userId?: { name?: string; image?: string } }
function CandidateCard({ candidate }: { candidate: Candidate }) {
  const name = candidate.userId?.name || "Name not shown";
  return (
    <article className="flex h-full flex-col gap-3.5 rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:border-line-strong hover:shadow-lg">
      <div className="flex items-center gap-3.5"><Avatar name={candidate.userId?.name} src={candidate.userId?.image} className="size-15" /><div className="min-w-0"><h3 className="text-lg leading-snug font-bold wrap-break-word text-ink"><Link href={`/candidates/${candidate._id}`} className="hover:text-brand">{name}</Link></h3>{candidate.designation && <p className="line-clamp-2 text-note text-ink-soft">{candidate.designation}</p>}</div></div>
      <Facts items={[[MapPin, candidate.userLocation], [Briefcase, candidate.totalExperience], [CalendarCheck, startText(candidate.availability)]]} />
      <Tags label="Skills" items={candidate.skills} max={5} />
      {!!candidate.badges?.length && <p className="flex items-center gap-1.5 text-note text-ink"><BadgeCheck aria-hidden="true" className="size-4.25 shrink-0 text-brand" />Passed the {candidate.badges[0].skill} test{candidate.badges.length > 1 && ` and ${candidate.badges.length - 1} more`}</p>}
      <Link href={`/candidates/${candidate._id}`} aria-label={`View the profile of ${name}`} className={buttonVariants({ variant: "outline", className: "mt-auto w-full" })}>View profile</Link>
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
  const answer = seekersData?.data as { seekers?: Candidate[]; counts?: Record<string, Record<string, number>>; pagination?: Paging } | undefined;
  const seekers = answer?.seekers || [], total = answer?.pagination?.total ?? seekers.length;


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
  return (
    <div className="bg-canvas">
      <Intro title="Find people open to work" text="Everyone here chose to be found. Search by role, skill or name.">
        <SearchFrame label="Search candidates" onSubmit={() => { setSearchQuery(searchInput.trim()); setPage(1); }} className="mt-3.5 max-w-160">
          <IconField icon={Search} label="Role or skill" type="search" maxLength={120} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="flex-[1_1_240px]" /><Button size="lg" type="submit">Search</Button></SearchFrame></Intro>
      <div role="region" aria-label="Candidate search results" id="candidate-results" className="jh-container grid scroll-mt-16 items-start gap-6 pt-10 pb-18 lg:grid-cols-[288px_minmax(0,1fr)]">
        <aside aria-label="Candidate filters" className="flex flex-col gap-5.5 rounded-2xl border border-line bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">Filters</h2>{chosen && <button type="button" onClick={clearFilters} className="cursor-pointer text-sm font-bold text-brand-700 hover:underline">Clear all</button>}</div>
          <div className="grid gap-5.5 sm:max-lg:grid-cols-3">{GROUPS.map(([key, title]) => <FilterGroup key={key} title={title}>{FILTER_OPTIONS[key].map(({ label, value }) =>
            <FilterChoice key={value} label={label} count={answer?.counts ? answer.counts[key]?.[value] || 0 : undefined} checked={filters[key] === value} onToggle={() => handleFilterChange(key, value)} />)}</FilterGroup>)}</div></aside>
        <div className="flex min-w-0 flex-col gap-4.5">
          <p aria-live="polite" className="text-lg leading-snug font-bold text-ink">{isLoading ? "Loading…" : isError ? "People" : `${total} ${total === 1 ? "person" : "people"}`}</p>
          {isLoading ? <div className="grid gap-4.5 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-60" />)}</div>
            : isError ? <ErrorState description="Candidate profiles could not be loaded." onRetry={() => void refetch()} />
              : seekers.length > 0 ? <><ul className={`grid gap-4.5 md:grid-cols-2 ${isFetching ? "opacity-70" : ""}`}>{seekers.map((candidate) => <li key={candidate._id}><CandidateCard candidate={candidate} /></li>)}</ul>
                <Pager pagination={answer?.pagination} busy={isFetching} onPage={(next) => { setPage(next); document.getElementById("candidate-results")?.scrollIntoView(); }} /></>
                : <EmptyState title="Nobody found" description="Try another word or fewer filters.">{chosen && <Button variant="outline" onClick={clearFilters}>Clear all filters</Button>}</EmptyState>}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-6"><div className="space-y-0.5"><p className="text-prose leading-snug font-bold text-ink">Looking for someone now?</p><p className="text-note text-ink-soft">Post the job and let people come to you as well.</p></div><Link href="/recruiter/create-job" className={buttonVariants()}>Post a job</Link></div>
        </div>
      </div>
    </div>
  );
}
