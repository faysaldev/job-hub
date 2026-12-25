"use client";

import { Button } from "@/src/components/ui/button";
import { useEffect, useState } from "react";
import { MapPin, Search } from "lucide-react";
import type { JobSearch } from "@/src/lib/jobSearch";
import LocationOptions, { LOCATION_OPTIONS_ID } from "@/src/components/jobs/LocationOptions";

interface SearchSectionProps { search: JobSearch; onChange: (change: Partial<JobSearch>) => void }

const control = "w-full min-w-0 bg-transparent py-2 text-sm text-ink placeholder:text-ink-soft";

/** What and where. Everything else is in the filters. Typed text is searched on Enter or the button. */
export default function SearchSection({ search, onChange }: SearchSectionProps) {
  const [words, setWords] = useState(search.q);
  const [place, setPlace] = useState(search.location);
  useEffect(() => setWords(search.q), [search.q]);
  useEffect(() => setPlace(search.location), [search.location]);

  const typed = (): Partial<JobSearch> => /^remote$/i.test(place.trim())
    ? { q: words.trim(), location: "", work: "remote" } : { q: words.trim(), location: place.trim() };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (/^remote$/i.test(place.trim())) setPlace("");
    onChange(typed());
  };
  return (
    <form role="search" aria-label="Jobs" onSubmit={submit} className="jh-search flex flex-col gap-1 rounded-3xl border border-line bg-white p-2 shadow-lg md:flex-row md:items-center md:rounded-(--jh-button-radius)">
      <div className="flex min-h-11 flex-[1.4] items-center gap-2.5 px-3">
        <Search size={18} className="shrink-0 text-ink-soft" aria-hidden="true" />
        <input type="search" aria-label="Job title, skill or keyword" placeholder="Job title, skill or keyword" maxLength={120}
          value={words} onChange={(event) => setWords(event.target.value)} className={control} />
      </div>
      <div className="flex min-h-11 flex-1 items-center gap-2.5 border-line px-3 max-md:border-t md:border-l">
        <MapPin size={18} className="shrink-0 text-ink-soft" aria-hidden="true" />
        <input aria-label="City or country" placeholder="City, country or Remote" maxLength={120} list={LOCATION_OPTIONS_ID}
          value={place} onChange={(event) => setPlace(event.target.value)} className={control} />
        <LocationOptions />
      </div>
      <Button size="lg" type="submit">Search</Button>
    </form>
  );
}
