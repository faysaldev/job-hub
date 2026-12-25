"use client";

import { buttonVariants } from "@/src/components/ui/button";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Card } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Badge } from "@/src/components/ui/badge";
import {
  Search,
  MapPin,
  Briefcase,
  Star,
  User,
  Globe,
  CheckCircle,
  Clock,
  Users,
  Sparkles,
  ArrowRight,
  Shield,
  SlidersHorizontal,
} from "lucide-react";
import { useGetAllSeekersQuery } from "@/src/redux/features/seeker/seekerApi";
import gsap from "gsap";
import { ErrorState } from "@/src/components/feedback/StateViews";

const FILTER_OPTIONS = {
  experienceLevel: [
    { label: "Entry Level", value: "entry-level" },
    { label: "Mid Level", value: "mid-level" },
    { label: "Senior Level", value: "senior-level" },
    { label: "Expert", value: "expert" },
  ],
  availability: [
    { label: "Immediately", value: "immediately" },
    { label: "1 Week", value: "1-week" },
    { label: "2 Weeks", value: "2-weeks" },
    { label: "1 Month", value: "1-month" },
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
    <div className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
        {title}
      </h4>
      <div className="space-y-2">
        {options.map((opt) => {
          const checked = active === opt.value;
          return (
            <label
              key={opt.value}
              className="group flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-canvas"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => onChange(opt.value)}
              />
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-lg border-2 transition-all duration-200 ${checked ? "border-ink bg-ink" : "border-line group-hover:border-brand-300"}`}
              >
                {checked && <div className="h-2 w-2 rounded-full bg-white" />}
              </div>
              <span
                className={`text-sm transition-colors ${checked ? "font-semibold text-ink" : "font-semibold text-ink-soft group-hover:text-brand"}`}
              >
                {opt.label}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function CandidateCard({ candidate }: { candidate: any }) {
  const skills: string[] = candidate.skills || [];
  return (
    <Card className="group relative overflow-hidden border border-line bg-white/95 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
      <div className="p-6 pb-0">
        <div className="flex flex-col items-start gap-6 md:flex-row">
          <div className="relative shrink-0">
            <div className="h-24 w-24 overflow-hidden rounded-3xl border border-line bg-canvas p-1 shadow-sm transition-transform duration-300 group-hover:scale-105">
              <img
                src={
                  candidate.userId?.image ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${candidate.userId?.name || "U"}`
                }
                alt={candidate.userId?.name}
                className="h-full w-full rounded-[1.25rem] object-cover"
              />
            </div>

          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-ink transition-colors group-hover:text-brand">
                  {candidate.userId?.name || "Anonymous Candidate"}
                </h3>
                <p className="mt-1 font-semibold text-ink-soft">
                  {candidate.designation || "Professional"}
                </p>
              </div>
              <Badge className="self-start border border-line bg-canvas px-3 py-1 text-xs font-semibold capitalize text-ink">
                {candidate.experienceLevel || "Professional"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2 text-sm text-ink-soft">
              {candidate.userLocation && (
                <span className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                  <MapPin className="h-4 w-4 text-ink" />
                  {candidate.userLocation}
                </span>
              )}
              {candidate.totalExperience && (
                <span className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                  <Briefcase className="h-4 w-4 text-ink" />
                  {candidate.totalExperience} exp
                </span>
              )}
              {candidate.availability && (
                <span className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                  <Clock className="h-4 w-4 text-ink" />
                  {candidate.availability.replace("-", " ")}
                </span>
              )}
              {candidate.jobType && (
                <span className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                  <Globe className="h-4 w-4 text-ink" />
                  {candidate.jobType}
                </span>
              )}
            </div>

            {candidate.aboutMe && (
              <p className="line-clamp-2 text-sm leading-7 text-ink-soft">
                {candidate.aboutMe}
              </p>
            )}

            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skills.slice(0, 5).map((s) => (
                  <Badge
                    key={s}
                    className="border border-line bg-canvas px-3 py-1 text-xs font-bold text-ink"
                  >
                    {s}
                  </Badge>
                ))}
                {skills.length > 5 && (
                  <Badge className="border-none bg-canvas px-3 py-1 text-xs font-bold text-ink-soft">
                    +{skills.length - 5}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-end gap-3 border-t border-line pt-3 sm:flex-row sm:items-center">
          <Link href={`/candidates/${candidate._id}`}>
            <Button
              variant="outline"
              className="h-11 border-line px-6 font-semibold text-ink hover:bg-canvas"
            >
              View Profile
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}

export default function CandidatesListingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    experienceLevel: "",
    availability: "",
    jobType: "",
    totalExperience: "",
    location: "",
  });
  const [sortBy, setSortBy] = useState("newest");

  const { data: seekersData, isLoading, isError, refetch } = useGetAllSeekersQuery({
    search: searchQuery,
    ...filters,
  });
  const seekers = seekersData?.data?.seekers || [];

  const sortedSeekers = [...seekers].sort((a, b) =>
    sortBy === "job-type"
      ? (a.jobType || "").localeCompare(b.jobType || "")
      : 0,
  );

  const handleFilterChange = (key: string, value: string) =>
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key as keyof typeof prev] === value ? "" : value,
    }));

  const clearFilters = () => {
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

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".candidate-card-item",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "power2.out" },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [sortedSeekers.length]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <section className="relative overflow-hidden bg-ink pt-32 pb-28 md:pt-40 md:pb-32">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/20 to-transparent" />
          <div className="absolute left-8 top-28 hidden h-28 w-64 rotate-[-8deg] rounded-[2rem] border border-white/10 bg-white/5 lg:block" />
          <div className="absolute bottom-14 right-10 hidden h-32 w-72 rotate-[7deg] rounded-[2rem] border border-white/10 bg-white/5 lg:block" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="mx-auto max-w-5xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              <span>Discover Exceptional Talent</span>
            </div>
            <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight text-white md:text-6xl">
              Find qualified candidates for your next great hire.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg font-medium leading-8 text-white/75">
              Browse candidate profiles by role, availability, location,
              experience, and work preference in a premium recruiter experience.
            </p>

            <div className="mx-auto mt-10 max-w-4xl">
              <div className="rounded-3xl border border-white/15 bg-white/95 p-3 shadow-2xl shadow-black/15 backdrop-blur-xl">
                <div className="flex flex-col gap-3 md:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
                    <Input
                      placeholder="Search by name, role, or skills..."
                      aria-label="Search candidates"
                      className="border-transparent pl-12 text-base"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && setSearchQuery(searchInput)
                      }
                    />
                  </div>
                  <Button
                    onClick={() => setSearchQuery(searchInput)}
                    className="h-14 bg-ink px-8 font-semibold text-white transition-all active:scale-[0.99] hover:bg-ink-hover"
                  >
                    Search Talent
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { icon: Shield, label: "Candidate Profiles" },
                { icon: Clock, label: "Availability Signals" },
                { icon: Briefcase, label: "Role-Based Search" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white/90 backdrop-blur-sm"
                >
                  <Icon className="mr-2 inline h-4 w-4" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div role="region" aria-label="Candidate search results" id="main-content" className="container mx-auto flex-1 px-6 py-14" ref={containerRef}>
        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="shrink-0 space-y-6 lg:w-80">
            <Card className="overflow-hidden border border-line bg-white/95 backdrop-blur pt-0">
              <div className="border-b border-line bg-canvas p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white">
                      <SlidersHorizontal className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-ink">Filters</h3>
                      <p className="text-xs font-semibold text-ink-soft">
                        Narrow your talent pool
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={clearFilters}
                    className="rounded-full px-3 py-2 text-xs font-semibold text-ink-soft transition-colors hover:bg-brand-50 hover:text-ink"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="space-y-6 divide-y divide-line p-5">
                <FilterGroup
                  title="Experience Level"
                  options={FILTER_OPTIONS.experienceLevel}
                  active={filters.experienceLevel}
                  onChange={(v) => handleFilterChange("experienceLevel", v)}
                />
                <div className="pt-6">
                  <FilterGroup
                    title="Availability"
                    options={FILTER_OPTIONS.availability}
                    active={filters.availability}
                    onChange={(v) => handleFilterChange("availability", v)}
                  />
                </div>
                <div className="pt-6">
                  <FilterGroup
                    title="Job Preference"
                    options={FILTER_OPTIONS.jobType}
                    active={filters.jobType}
                    onChange={(v) => handleFilterChange("jobType", v)}
                  />
                </div>
              </div>
            </Card>

            <div className="rounded-2xl border border-line bg-white shadow-sm p-6"><h3 className="font-semibold text-ink">Hiring for a role?</h3><p className="mt-2 text-sm leading-6 text-ink-soft">Create a recruiter account to manage applications, interviews and your company profile.</p><Link href="/auth" className={buttonVariants({ className: "mt-5" })}>Get started <ArrowRight size={16}/></Link></div>
          </aside>

          <div className="flex-1">
            {isLoading ? (
              <div className="space-y-5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-56 animate-pulse rounded-3xl border border-line bg-white/80 shadow-sm"
                  />
                ))}
              </div>
            ) : isError ? (
              <ErrorState description="Candidate profiles could not be loaded." onRetry={() => void refetch()} />
            ) : sortedSeekers.length > 0 ? (
              <div className="space-y-5">
                {sortedSeekers.map((s: any) => (
                  <div key={s._id} className="candidate-card-item">
                    <CandidateCard candidate={s} />
                  </div>
                ))}
              </div>
            ) : (
              <Card className="border border-dashed border-line bg-white/80 p-12 text-center ">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-50">
                  <User className="h-9 w-9 text-ink-soft" />
                </div>
                <h3 className="mb-2 text-2xl font-semibold text-ink">
                  No candidates found
                </h3>
                <p className="mx-auto max-w-sm text-ink-soft">
                  Try adjusting your search or filters to discover more talent.
                </p>
                <Button
                  variant="outline"
                  className="mt-6 border-line font-semibold text-ink hover:bg-canvas"
                  onClick={clearFilters}
                >
                  Clear Filters
                </Button>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
