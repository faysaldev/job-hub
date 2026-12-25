"use client";

import { Button } from "@/src/components/ui/button";
import SearchFrame, { IconField } from "@/src/components/public/SearchFrame";
import { useEffect, useState } from "react";
import { MapPin, Search } from "lucide-react";
import type { JobSearch } from "@/src/lib/jobSearch";
import LocationOptions, { LOCATION_OPTIONS_ID } from "@/src/components/jobs/LocationOptions";

interface SearchSectionProps { search: JobSearch; onChange: (change: Partial<JobSearch>) => void }

/** What and where. Everything else is in the filters. Typed text is searched on Enter or the button. */
export default function SearchSection({ search, onChange }: SearchSectionProps) {
  const [words, setWords] = useState(search.q);
  const [place, setPlace] = useState(search.location);
  useEffect(() => setWords(search.q), [search.q]);
  useEffect(() => setPlace(search.location), [search.location]);

  const typed = (): Partial<JobSearch> => /^remote$/i.test(place.trim())
    ? { q: words.trim(), location: "", work: "remote" } : { q: words.trim(), location: place.trim() };
  const submit = () => {
    if (/^remote$/i.test(place.trim())) setPlace("");
    onChange(typed());
  };
  return (
    <SearchFrame label="Search jobs" onSubmit={submit} className="max-w-215">
      <IconField icon={Search} label="Job title, skill or company" type="search" maxLength={120} value={words} onChange={(event) => setWords(event.target.value)} className="flex-[2_1_240px]" />
      <div className="flex-[1_1_200px]"><IconField icon={MapPin} label="City, country or remote" maxLength={120} list={LOCATION_OPTIONS_ID} value={place} onChange={(event) => setPlace(event.target.value)} /><LocationOptions /></div>
      <Button size="lg" type="submit">Search jobs</Button>
    </SearchFrame>
  );
}
