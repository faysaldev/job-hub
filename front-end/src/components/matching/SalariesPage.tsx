"use client";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState } from "react";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import { COUNTRIES } from "@/src/lib/countries";
import { jobCategories } from "@/src/lib/jobCategories";
import { useGetSalaryInsightsQuery, type SalaryFilters } from "@/src/redux/features/matching/matchingApi";
import SalaryRange, { yearly } from "./SalaryRange";

const LEVELS: Record<string, string> = { entry: "Entry", junior: "Junior", mid: "Mid", senior: "Senior", lead: "Lead" };
export default function SalariesPage() {
  const [title, setTitle] = useState("");
  const [filters, setFilters] = useState<SalaryFilters>({});
  /** A new role or place may not have the chosen currency, so that choice starts again. */
  const change = (next: SalaryFilters) => setFilters((old) => Object.fromEntries(Object.entries({ ...old, currency: undefined, ...next }).filter(([, value]) => value)));
  const { data, isLoading, isFetching, isError, refetch } = useGetSalaryInsightsQuery(filters);
  const category = jobCategories.find((item) => item.id === filters.category);
  const overall = data?.overall;
  const max = Math.max(...[overall, ...(data?.levels || [])].map((row) => row?.high || 0)) * 1.1;
  return <PublicPage className="bg-canvas"><PageHero title={<>Know what the job <Mark>pays</Mark></>}>What jobs on JobHub paid in the last 12 months, by role, place and level.</PageHero>
    <div className="jh-container max-w-5xl! space-y-6 pb-20">
    <form className="relative z-10 -mt-14 grid gap-4 rounded-3xl border border-line bg-white p-5 shadow-lg sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => { event.preventDefault(); change({ q: title.trim() }); }}>
      <label className="text-sm font-medium text-ink">Job title<Input className="mt-1.5" maxLength={100} value={title} placeholder="Accountant" onChange={(event) => setTitle(event.target.value)} onBlur={() => { if (title.trim() !== (filters.q || "")) change({ q: title.trim() }); }} /></label>
      <label className="text-sm font-medium text-ink">Category<NativeSelect className="mt-1.5" value={filters.category || ""} onChange={(event) => change({ category: event.target.value, subcategory: undefined })}>
        <option value="">All categories</option>{jobCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></label>
      <label className="text-sm font-medium text-ink">Role<NativeSelect className="mt-1.5" disabled={!category} value={filters.subcategory || ""} onChange={(event) => change({ subcategory: event.target.value })}>
        <option value="">{category ? "All roles" : "Choose a category first"}</option>{category?.subcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></label>
      <label className="text-sm font-medium text-ink">Country<NativeSelect className="mt-1.5" value={filters.country || ""} onChange={(event) => change({ country: event.target.value })}>
        <option value="">All countries</option>{COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</NativeSelect></label>
      <button className="sr-only">Show salaries</button>
    </form>
    <section aria-live="polite" className={`rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8 ${isFetching && !isLoading ? "opacity-70" : ""}`}>
      {isLoading && <div className="h-40 jh-skeleton rounded-2xl" aria-label="Loading salaries" />}
      {isError && <p role="alert" className="text-sm text-red-700">Could not load salaries. <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></p>}
      {data && !isError && <>
        {data.currencies.length > 1 && <div role="group" aria-label="Currency" className="mb-6 flex flex-wrap gap-2">{data.currencies.map(({ code, jobs }) => <button key={code} type="button" aria-pressed={data.currency === code}
          onClick={() => setFilters({ ...filters, currency: code })} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${data.currency === code ? "border-ink bg-ink text-white" : "border-line-strong text-ink hover:bg-gray-50"}`}>{code} ({jobs})</button>)}</div>}
        {!overall ? <div className="py-8 text-center"><p className="font-semibold text-ink">Not enough jobs to show pay yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Figures appear once at least {data.minimumJobs} jobs from several companies list their pay. Try a wider search.</p></div> : <>
          <p className="text-sm text-ink-soft">Middle yearly pay</p>
          <p className="mb-6 mt-1 text-4xl font-semibold text-ink">{yearly(overall.median, data.currency)}<span className="ml-3 text-sm font-normal text-ink-soft">from {overall.jobs} jobs</span></p>
          <SalaryRange pay={overall} currency={data.currency} max={max} />
          {data.levels.length > 0 && <div className="mt-8 border-t border-line pt-6"><h2 className="mb-5 font-semibold text-ink">By experience level</h2>
            <ul className="space-y-6">{data.levels.map((row) => <li key={row.level} className="grid gap-2 sm:grid-cols-[150px_1fr] sm:gap-6">
              <p><span className="block font-semibold text-ink">{LEVELS[row.level]}</span><span className="text-sm text-ink-soft">{yearly(row.median, data.currency)} · {row.jobs} jobs</span></p>
              <SalaryRange pay={row} currency={data.currency} max={max} /></li>)}</ul></div>}
        </>}
      </>}
    </section>
    <p className="text-sm leading-6 text-ink-soft">Based on pay listed in job posts, not on what people were hired for. Hourly, daily, weekly and monthly pay is converted to a full-time year. Currencies are never mixed.</p>
  </div></PublicPage>;
}
