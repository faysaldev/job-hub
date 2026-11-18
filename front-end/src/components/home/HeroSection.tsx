"use client";

import { useState } from "react";
import {
  MapPin,
  Search,
  Sparkles,
  X,
  ChevronDown,
} from "lucide-react";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

interface HeroSectionProps {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  onSearch: (params?: { query?: string; location?: string }) => void;
  onTrendingClick: (term: string) => void;
  heroJobs?: DiscoveryJob[];
  isLoading?: boolean;
  totalCategoryJobs?: number;
}

const POPULAR_TAGS = [
  "Video Editor",
  "UI/UX Designer",
  "Motion Designer",
  "Content Creator",
  "Brand Identity",
  "Full Stack Dev",
];

const LOCATION_OPTIONS = [
  "All Countries",
  "United States",
  "United Kingdom",
  "Germany",
  "Canada",
  "Remote",
];

export default function HeroSection({
  searchQuery,
  setSearchQuery,
  onSearch,
  onTrendingClick,
}: HeroSectionProps) {
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState("All Countries");
  const [showLocationMenu, setShowLocationMenu] = useState(false);

  const removeTag = (tagToRemove: string) => {
    setActiveTags(activeTags.filter((t) => t !== tagToRemove));
  };

  const addTag = (newTag: string) => {
    const trimmed = newTag.trim();
    if (trimmed && !activeTags.includes(trimmed)) {
      setActiveTags([...activeTags, trimmed]);
      setSearchQuery(trimmed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (searchQuery.trim()) {
        addTag(searchQuery);
      }
      onSearch({
        query: searchQuery.trim() || activeTags.join(" "),
        location: selectedLocation === "All Countries" ? "" : selectedLocation,
      });
    }
  };

  const handleSearchSubmit = () => {
    onSearch({
      query: searchQuery.trim() || activeTags.join(" "),
      location: selectedLocation === "All Countries" ? "" : selectedLocation,
    });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#f0f9ff]/60 via-white to-white py-16 sm:py-20 lg:py-24">
      {/* Subtle background ambient blur */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-sky-100/40 blur-3xl" />

      <div className="jh-container relative z-10 mx-auto max-w-5xl text-center">
        {/* Top Announcement Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white/90 px-4 py-1.5 shadow-xs backdrop-blur-md transition-transform hover:scale-[1.02]">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 text-sky-600">
            <Sparkles size={12} className="text-sky-600" />
          </span>
          <span className="text-xs font-semibold text-neutral-800">
            10,000+ Creative Professionals Ready to Collaborate
          </span>
        </div>

        {/* Main Title */}
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl lg:leading-[1.12]">
          Hire the Perfect <br className="hidden sm:inline" />
          <span className="text-neutral-950">Creative Talent</span>
        </h1>

        {/* Subtitle */}
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
          Connect with vetted video editors, designers, photographers, and creative pros to bring your projects to life.
        </p>

        {/* Floating Unified Search Bar */}
        <div className="mx-auto mt-8 max-w-3xl">
          <div className="rounded-2xl border border-neutral-200/90 bg-white p-2 shadow-lg shadow-sky-950/5 transition-all focus-within:border-sky-300 focus-within:shadow-sky-500/10 sm:rounded-full sm:p-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {/* Keyword / Role Input + Tag Chips */}
              <div className="flex flex-1 flex-wrap items-center gap-1.5 px-3 py-1">
                <Search size={16} className="text-neutral-400 shrink-0" />
                {activeTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-neutral-400 hover:text-black"
                      aria-label={`Remove ${tag}`}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    activeTags.length
                      ? "Add more skills..."
                      : "Search by role, skill, or keyword..."
                  }
                  className="min-w-[140px] flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>

              {/* Divider */}
              <div className="hidden h-7 w-px bg-neutral-200 sm:block" />

              {/* Location Select */}
              <div className="relative shrink-0 px-2 sm:px-0">
                <button
                  type="button"
                  onClick={() => setShowLocationMenu(!showLocationMenu)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-50 sm:w-auto sm:justify-start"
                >
                  <MapPin size={15} className="text-neutral-400 shrink-0" />
                  <span className="truncate max-w-[120px] font-medium text-neutral-700">
                    {selectedLocation}
                  </span>
                  <ChevronDown size={14} className="text-neutral-400 shrink-0" />
                </button>

                {showLocationMenu && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-neutral-100 bg-white p-1.5 shadow-xl">
                    {LOCATION_OPTIONS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setSelectedLocation(loc);
                          setShowLocationMenu(false);
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                          selectedLocation === loc
                            ? "bg-sky-50 text-sky-700 font-semibold"
                            : "text-neutral-700 hover:bg-neutral-100"
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Search Action Button */}
              <button
                type="button"
                onClick={handleSearchSubmit}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0369a1] px-6 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#0284c7] hover:shadow-md sm:rounded-full sm:px-7"
              >
                Search
              </button>
            </div>
          </div>
        </div>

        {/* Popular Tags Row */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500">
          <span className="font-semibold text-neutral-600">Popular:</span>
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                addTag(tag);
                onTrendingClick(tag);
              }}
              className="rounded-full border border-neutral-200/80 bg-white px-3 py-1 font-medium text-neutral-600 shadow-2xs transition-colors hover:border-sky-300 hover:bg-sky-50/50 hover:text-sky-700"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
