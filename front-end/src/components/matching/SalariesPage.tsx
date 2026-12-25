"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { Bars, Columns, Intro, Panel, Rows, textLink } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { COUNTRIES } from "@/src/lib/countries";
import { jobCategories } from "@/src/lib/jobCategories";
import { jobPay } from "@/src/lib/jobPresentation";
import { useSearchJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSalaryInsightsQuery, type SalaryFilters } from "@/src/redux/features/matching/matchingApi";
import SalaryRange, { LEVEL_NAMES, payScale, yearly } from "./SalaryRange";

/** Jobs a reader could apply to now, for the same title and field. */
function OpenNow({ filters }: { filters: SalaryFilters }) {
  const { data } = useSearchJobsQuery({ search: filters.q, category: filters.category, subcategory: filters.subcategory, page: 1, limit: 3 });
  const jobs = data?.data.jobs || [];
  return !jobs.length ? null : <Panel title="Open now"><Rows label="Open jobs" className="*:py-3.5 *:first:pt-1 *:last:pb-0">{jobs.map((job) => { const company = job.company as unknown as { companyName?: string } | undefined; return (
    <li key={job._id} className="space-y-1"><Link href={`/job/${job._id}`} className={`${textLink} text-field`}>{job.title}</Link>{company?.companyName && <p className="text-note text-ink-soft">{company.companyName}</p>}<p className="text-sm font-bold text-ink">{jobPay(job)}</p></li>); })}</Rows></Panel>;
}

export default function SalariesPage() {
  const [form, setForm] = useState({ q: "", category: "", subcategory: "", country: "" });
  const [filters, setFilters] = useState<SalaryFilters>({});
  const { data, isLoading, isFetching, isError, refetch } = useGetSalaryInsightsQuery(filters);
  const fields = jobCategories.find((item) => item.id === form.category)?.subcategories || [];
  const set = (change: Partial<typeof form>) => setForm({ ...form, ...change });
  /** A new title or place may not have the chosen currency, so that choice starts again. */
  const show = () => setFilters(Object.fromEntries(Object.entries({ ...form, q: form.q.trim() }).filter(([, value]) => value)));
  const overall = data?.overall, category = jobCategories.find((item) => item.id === filters.category), country = COUNTRIES.find((item) => item.code === filters.country)?.name;
  const title = filters.q || category?.subcategories.find((item) => item.id === filters.subcategory)?.name || category?.name || "All jobs";
  const scale = overall && payScale([overall, ...data.levels]), pay = (amount: number) => yearly(amount, data!.currency);
  return <PublicPage className="bg-canvas"><Intro title="Know what the job pays" text="From job posts on JobHub in the last 12 months, by title, place and level." />
    <div className="jh-container flex flex-col gap-6 pt-10 pb-18">
      <Panel as="div"><form className="grid items-end gap-3.5 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none" onSubmit={(event) => { event.preventDefault(); show(); }}>
        <Field id="pay-title" label="Job title"><Input id="pay-title" maxLength={100} value={form.q} placeholder="Any title" onChange={(event) => set({ q: event.target.value })} /></Field>
        <Field id="pay-category" label="Category"><NativeSelect id="pay-category" value={form.category} onChange={(event) => set({ category: event.target.value, subcategory: "" })}><option value="">All categories</option>{jobCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>
        {fields.length > 0 && <Field id="pay-field" label="Field"><NativeSelect id="pay-field" value={form.subcategory} onChange={(event) => set({ subcategory: event.target.value })}><option value="">All of {jobCategories.find((item) => item.id === form.category)?.name}</option>{fields.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>}
        <Field id="pay-country" label="Country"><NativeSelect id="pay-country" value={form.country} onChange={(event) => set({ country: event.target.value })}><option value="">All countries</option>{COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</NativeSelect></Field>
        <Button type="submit" className="h-11.5">{!isFetching && <Search />}Show pay</Button></form></Panel>
      <div aria-live="polite" aria-busy={isFetching} className={isFetching && !isLoading ? "opacity-70" : ""}>
        {isLoading ? <Skeleton className="h-100" /> : isError ? <ErrorState description="The pay figures could not be loaded." onRetry={() => void refetch()} /> : data && <Columns main={
          <Panel className="gap-6.5" title={title} note={overall ? `${overall.jobs} job posts, ${country || "all countries"}` : country || "All countries"} action={data.currencies.length > 1 && <NativeSelect aria-label="Currency" className="w-auto" value={data.currency} onChange={(event) => setFilters({ ...filters, currency: event.target.value })}>{data.currencies.map(({ code, jobs }) => <option key={code} value={code}>{code} ({jobs})</option>)}</NativeSelect>}>
            {!overall || !scale ? <div className="space-y-2 pb-2"><p className="text-prose font-bold text-ink">Not enough job posts yet</p><p className="max-w-120 text-field text-ink-soft">Pay shows here once at least {data.minimumJobs} job posts from several companies match. Try a wider title or all countries.</p></div> : <>
              <p className="flex items-center gap-3 text-ink"><span className="text-intro leading-none font-bold tracking-[-.03em]">{pay(overall.median)}</span><span className="text-note text-ink-soft">Middle pay<br />for a year</span></p>
              <SalaryRange pay={overall} currency={data.currency} {...scale} />
              <p className="text-field text-ink">Half of these jobs pay between {pay(overall.low)} and {pay(overall.high)}.</p>
              {data.levels.length > 0 && <div className="space-y-2"><h3 className="text-prose leading-snug font-bold text-ink">By level</h3>
                <Rows label="Pay by level" className="*:last:pb-0">{data.levels.map((row) => <li key={row.level} className="grid grid-cols-[84px_minmax(0,1fr)_48px] items-center gap-3 sm:grid-cols-[110px_minmax(0,1fr)_56px] sm:gap-4.5">
                  <p><span className="block text-sm font-bold text-ink">{LEVEL_NAMES[row.level] ?? row.level}</span><span className="text-note text-ink-soft">{row.jobs} posts</span></p><SalaryRange pay={row} currency={data.currency} {...scale} /><p className="text-right font-bold text-ink">{pay(row.median)}</p></li>)}</Rows></div>}</>}
          </Panel>} side={<>
          {(data.places?.length || 0) > 0 && <Panel title="By place"><Bars marks="Middle pay for a year" max={Math.max(...data.places.map((row) => row.median))} items={data.places.map((row) => ({ name: row.place, value: row.median, text: pay(row.median) }))} /></Panel>}
          <OpenNow filters={filters} /></>} />}
      </div>
      <p className="text-note text-ink-soft">Based on pay listed in job posts, not on what people were hired for. Hourly, daily, weekly and monthly pay is turned into a full year. Currencies are never mixed.</p>
    </div></PublicPage>;
}
