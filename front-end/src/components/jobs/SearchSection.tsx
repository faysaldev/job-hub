"use client";

import { useEffect, useState } from "react";
import { Briefcase, DollarSign, MapPin, Search } from "lucide-react";
import { JOB_TYPES, PAY_BANDS, payLabel, type JobSearch } from "@/src/lib/jobSearch";
import LocationOptions, { LOCATION_OPTIONS_ID } from "@/src/components/jobs/LocationOptions";

interface SearchSectionProps { search: JobSearch; onChange: (change: Partial<JobSearch>) => void }

const field = "flex min-h-10 items-center gap-2 rounded-lg px-2.5 focus-within:bg-gray-50 lg:border-l lg:border-gray-200 lg:rounded-none";
const control = "w-full min-w-0 bg-transparent py-2 text-sm text-ink placeholder:text-gray-500";

/** Typed text is searched on Enter or the button; the menus act at once. */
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
  const band = PAY_BANDS.findIndex(({ min, max }) => min === search.min && max === search.max);
  const payValue = !search.min && !search.max ? "" : band >= 0 ? String(band) : "custom";
  const typeValue = search.types.length > 1 ? "several" : search.types[0] || "";

  return (
    <section className="border-b border-line bg-white py-6" aria-label="Search jobs">
      <div className="jh-container">
        <form role="search" onSubmit={submit} className="rounded-3xl border border-line bg-white p-2 shadow-lg lg:rounded-full">
          <div className="flex flex-col gap-1 lg:flex-row lg:items-center">
            <div className="flex min-h-10 flex-[2] items-center gap-2 px-2.5">
              <Search size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
              <input type="search" aria-label="Job title, skill or keyword" placeholder="Job title, skill or keyword" maxLength={120}
                value={words} onChange={(event) => setWords(event.target.value)} className={control} />
            </div>
            <div className={`${field} flex-1`}>
              <MapPin size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
              <input aria-label="City or country" placeholder="City, country or Remote" maxLength={120} list={LOCATION_OPTIONS_ID}
                value={place} onChange={(event) => setPlace(event.target.value)} className={control} />
              <LocationOptions />
            </div>
            <div className={field}>
              <Briefcase size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
              <select aria-label="Job type" value={typeValue} className={control}
                onChange={(event) => onChange({ ...typed(), types: event.target.value ? [event.target.value] : [] })}>
                <option value="">Any job type</option>
                {typeValue === "several" && <option value="several" disabled>{search.types.length} job types</option>}
                {JOB_TYPES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <div className={field}>
              <DollarSign size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
              <select aria-label="Yearly pay" value={payValue} className={control}
                onChange={(event) => onChange({ ...typed(), ...(event.target.value ? PAY_BANDS[Number(event.target.value)] : { min: undefined, max: undefined }) })}>
                <option value="">Any pay</option>
                {payValue === "custom" && <option value="custom" disabled>{payLabel(search.min, search.max)}</option>}
                {PAY_BANDS.map(({ min, max }, index) => <option key={index} value={index}>{payLabel(min, max)}</option>)}
              </select>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white hover:bg-gray-800">Search</button>
          </div>
        </form>
      </div>
    </section>
  );
}
