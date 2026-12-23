"use client";
import { useState } from "react";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { COUNTRIES } from "@/src/lib/countries";
import { jobCategories } from "@/src/lib/jobCategories";
import { useGetSalaryInsightsQuery, type SalaryFilters } from "@/src/redux/features/matching/matchingApi";
import SalaryRange, { yearly } from "./SalaryRange";

const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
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
  return <div className="flex min-h-screen flex-col bg-[#F6F8FB]"><Header /><main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-5 py-12">
    <header><h1 className="text-3xl font-semibold tracking-tight text-[#163B5C] sm:text-4xl">Salaries</h1>
      <p className="mt-2 max-w-2xl text-[#516C83]">What jobs on JobHub paid in the last 12 months, by role, place and level.</p></header>
    <form className="grid gap-4 rounded-xl border border-[#d9e3ea] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => { event.preventDefault(); change({ q: title.trim() }); }}>
      <label className="text-xs font-medium text-slate-700">Job title<input className={input} maxLength={100} value={title} placeholder="e.g. Accountant" onChange={(event) => setTitle(event.target.value)} onBlur={() => { if (title.trim() !== (filters.q || "")) change({ q: title.trim() }); }} /></label>
      <label className="text-xs font-medium text-slate-700">Category<select className={input} value={filters.category || ""} onChange={(event) => change({ category: event.target.value, subcategory: undefined })}>
        <option value="">All categories</option>{jobCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-xs font-medium text-slate-700">Role<select className={input} disabled={!category} value={filters.subcategory || ""} onChange={(event) => change({ subcategory: event.target.value })}>
        <option value="">{category ? "All roles" : "Choose a category first"}</option>{category?.subcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-xs font-medium text-slate-700">Country<select className={input} value={filters.country || ""} onChange={(event) => change({ country: event.target.value })}>
        <option value="">All countries</option>{COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
      <button className="sr-only">Show salaries</button>
    </form>
    <section aria-live="polite" className={`rounded-xl border border-[#d9e3ea] bg-white p-6 ${isFetching && !isLoading ? "opacity-70" : ""}`}>
      {isLoading && <div className="h-40 animate-pulse rounded-lg bg-slate-100" aria-label="Loading salaries" />}
      {isError && <p role="alert" className="text-sm text-red-700">Could not load salaries. <button type="button" className="underline" onClick={() => void refetch()}>Retry</button></p>}
      {data && !isError && <>
        {data.currencies.length > 1 && <div role="group" aria-label="Currency" className="mb-6 flex flex-wrap gap-2">{data.currencies.map(({ code, jobs }) => <button key={code} type="button" aria-pressed={data.currency === code}
          onClick={() => setFilters({ ...filters, currency: code })} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${data.currency === code ? "border-[#163B5C] bg-[#163B5C] text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>{code} ({jobs})</button>)}</div>}
        {!overall ? <div className="py-8 text-center"><p className="font-semibold text-[#163B5C]">Not enough jobs to show pay yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#516C83]">Figures appear once at least {data.minimumJobs} jobs from several companies list their pay. Try a wider search.</p></div> : <>
          <p className="text-sm text-[#516C83]">Middle yearly pay</p>
          <p className="mb-6 mt-1 text-4xl font-semibold text-[#163B5C]">{yearly(overall.median, data.currency)}<span className="ml-3 text-sm font-normal text-[#516C83]">from {overall.jobs} jobs</span></p>
          <SalaryRange pay={overall} currency={data.currency} max={max} />
          {data.levels.length > 0 && <div className="mt-8 border-t border-slate-100 pt-6"><h2 className="mb-5 font-semibold text-[#163B5C]">By experience level</h2>
            <ul className="space-y-6">{data.levels.map((row) => <li key={row.level} className="grid gap-2 sm:grid-cols-[150px_1fr] sm:gap-6">
              <p><span className="block font-semibold text-[#163B5C]">{LEVELS[row.level]}</span><span className="text-sm text-[#516C83]">{yearly(row.median, data.currency)} · {row.jobs} jobs</span></p>
              <SalaryRange pay={row} currency={data.currency} max={max} /></li>)}</ul></div>}
        </>}
      </>}
    </section>
    <p className="text-xs leading-5 text-[#516C83]">Based on pay listed in job posts, not on what people were hired for. Hourly, daily, weekly and monthly pay is converted to a full-time year. Currencies are never mixed.</p>
  </main><Footer /></div>;
}
