"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Search, Sparkles } from "lucide-react";
import type { JobCategory } from "@/src/lib/jobCategories";
import LocationOptions, { LOCATION_OPTIONS_ID } from "@/src/components/jobs/LocationOptions";

interface HeroSectionProps {
  openJobs: number;
  categories: JobCategory[];
  onSearch: (query: string, location: string) => void;
}

export default function HeroSection({ openJobs, categories, onSearch }: HeroSectionProps) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const popular = categories.filter(({ count }) => count > 0).sort((a, b) => b.count - a.count).slice(0, 5);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white py-16 sm:py-20 lg:py-24">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="jh-container relative z-10 mx-auto max-w-5xl text-center">
        {openJobs > 0 && (
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/90 px-4 py-1.5 text-xs font-semibold text-gray-800 shadow-xs">
            <Sparkles size={14} className="text-brand-700" aria-hidden="true" /> {openJobs.toLocaleString("en-US")} open {openJobs === 1 ? "job" : "jobs"} right now
          </p>
        )}
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-gray-950 sm:text-5xl lg:text-6xl lg:leading-[1.12]">
          Find your next job. <br className="hidden sm:inline" />Hire your next teammate.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
          Search open jobs, apply, and follow every application, interview and offer in one place.
        </p>

        <form role="search" aria-label="Search jobs" onSubmit={(event) => { event.preventDefault(); onSearch(query, location); }}
          className="mx-auto mt-8 flex max-w-3xl flex-col gap-2 rounded-2xl border border-gray-200/90 bg-white p-2 shadow-lg shadow-brand-950/5 focus-within:border-brand-300 sm:flex-row sm:items-center sm:rounded-full">
          <label className="flex flex-1 items-center gap-2 px-3">
            <Search size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
            <input type="search" aria-label="Job title, skill or keyword" placeholder="Job title, skill or keyword" maxLength={120} value={query}
              onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-gray-900 placeholder:text-gray-500" />
          </label>
          <label className="flex flex-1 items-center gap-2 border-gray-200 px-3 max-sm:border-t sm:max-w-64 sm:border-l">
            <MapPin size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
            <input aria-label="City or country" placeholder="City, country or Remote" maxLength={120} list={LOCATION_OPTIONS_ID} value={location}
              onChange={(event) => setLocation(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-gray-900 placeholder:text-gray-500" />
            <LocationOptions />
          </label>
          <button type="submit" className="inline-flex h-11 items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-700 sm:rounded-full">Search jobs</button>
        </form>

        {popular.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-gray-600">
            <span className="font-semibold">Hiring now:</span>
            {popular.map(({ id, name }) => (
              <Link key={id} href={`/job?category=${encodeURIComponent(id)}`}
                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:border-brand-300 hover:bg-brand-50">{name}</Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
