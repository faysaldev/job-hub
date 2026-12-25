"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import LocationOptions, { LOCATION_OPTIONS_ID } from "@/src/components/jobs/LocationOptions";
import { Button } from "@/src/components/ui/button";
import { readSearch, searchPath } from "@/src/lib/jobSearch";

const field = "min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-gray-500";

export default function HeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState(""), [location, setLocation] = useState("");
  return (
    <form role="search" aria-label="Search jobs" onSubmit={(event) => { event.preventDefault(); router.push(searchPath(readSearch(new URLSearchParams({ s: query, location })))); }}
      className="jh-search mx-auto mt-8 flex max-w-2xl flex-col gap-1 rounded-3xl border border-line bg-white p-2 text-left shadow-lg sm:flex-row sm:items-center sm:rounded-(--jh-button-radius)">
      <label className="flex flex-1 items-center gap-2 px-3"><Search aria-hidden="true" className="size-4 shrink-0 text-gray-500" />
        <input type="search" aria-label="Job title, skill or keyword" placeholder="Job title, skill or keyword" maxLength={120} value={query} onChange={(event) => setQuery(event.target.value)} className={field} /></label>
      <label className="flex flex-1 items-center gap-2 border-line px-3 max-sm:border-t sm:max-w-60 sm:border-l"><MapPin aria-hidden="true" className="size-4 shrink-0 text-gray-500" />
        <input aria-label="City or country" placeholder="City, country or Remote" maxLength={120} list={LOCATION_OPTIONS_ID} value={location} onChange={(event) => setLocation(event.target.value)} className={field} /><LocationOptions /></label>
      <Button type="submit" className="h-11 px-6">Search jobs</Button>
    </form>
  );
}
