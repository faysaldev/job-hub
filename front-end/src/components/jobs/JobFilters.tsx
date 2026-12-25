"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { jobCategories } from "@/src/lib/jobCategories";
import { JOB_TYPES, LEVELS, POSTED, SIZES, WORK, readPay, toggled, type JobSearch, type SearchChange } from "@/src/lib/jobSearch";
import type { SearchJobsData } from "@/src/redux/features/jobs/jobsApi";

interface JobFiltersProps { search: JobSearch; facets?: SearchJobsData["facets"]; onChange: (change: SearchChange) => void }

export const FilterGroup = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="flex min-w-0 flex-col gap-1"><legend className="pb-2 text-field leading-snug font-bold text-ink">{title}</legend>{children}</fieldset>;
/** A tick box with how many it would find. One that finds nothing cannot be ticked. */
export const FilterChoice = ({ label, count, checked, onToggle, nested }: { label: string; count?: number; checked: boolean; onToggle: () => void; nested?: boolean }) => {
  const off = count === 0 && !checked;
  return <label className={`flex min-h-8.5 items-center gap-2.5 text-sm font-medium ${off ? "text-gray-500" : "cursor-pointer text-ink hover:text-brand"} ${nested ? "ml-7" : ""}`}>
    <Checkbox checked={checked} disabled={off} onCheckedChange={onToggle} aria-label={count === undefined ? label : `${label}, ${count} found`} /><span className="min-w-0 flex-1">{label}</span>{count !== undefined && <span aria-hidden="true" className="text-note tabular-nums text-ink-soft">{count}</span>}</label>;
};

const boxText = (value?: number) => value ? `$${value.toLocaleString("en-US")}` : "";
/** Typed amounts count when the field is left or Enter is pressed. */
function PayRange({ min, max, onChange }: { min?: number; max?: number; onChange: JobFiltersProps["onChange"] }) {
  const [low, setLow] = useState(boxText(min)), [high, setHigh] = useState(boxText(max)), [problem, setProblem] = useState(""), id = useId();
  useEffect(() => { setLow(boxText(min)); setHigh(boxText(max)); setProblem(""); }, [min, max]);
  const apply = () => {
    const from = readPay(low), to = readPay(high);
    if ((low.trim() && !from) || (high.trim() && !to)) return setProblem("Enter amounts such as 50000 or 50k.");
    if (from && to && from > to) return setProblem("The lowest amount is higher than the highest.");
    setProblem("");
    if (from !== min || to !== max) onChange({ min: from, max: to });
  };
  return <FilterGroup title="Yearly pay"><form noValidate onSubmit={(event) => { event.preventDefault(); apply(); }} className="grid grid-cols-2 gap-2.5">
    <Field id={`${id}-from`} label="From"><Input id={`${id}-from`} inputMode="numeric" value={low} placeholder="Any" aria-describedby={`${id}-note`} onChange={(event) => setLow(event.target.value)} onBlur={apply} /></Field>
    <Field id={`${id}-to`} label="To"><Input id={`${id}-to`} inputMode="numeric" value={high} placeholder="Any" aria-describedby={`${id}-note`} onChange={(event) => setHigh(event.target.value)} onBlur={apply} /></Field>
    <button type="submit" className="sr-only">Use these amounts</button></form>
    <p id={`${id}-note`} role={problem ? "alert" : undefined} className={`pt-1.5 text-note ${problem ? "text-destructive" : "text-ink-soft"}`}>{problem || "In US dollars. Other currencies are left out."}</p></FilterGroup>;
}

export default function JobFilters({ search, facets, onChange }: JobFiltersProps) {
  const known = !!facets, id = useId(), [every, setEvery] = useState(false);
  const count = (rows: Array<{ count: number }> | undefined, match: (row: never) => boolean) => known ? rows?.find(match as (row: { count: number }) => boolean)?.count || 0 : undefined;
  const chosen = jobCategories.find((category) => category.id === search.category);
  // Categories with jobs come first; the empty ones wait behind a button.
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: count(facets?.categories, (row: { category: string }) => row.category === id) })).sort((a, b) => (b.count || 0) - (a.count || 0));
  const withJobs = categories.filter((category) => category.count !== 0 || category.id === search.category), empty = categories.length - withJobs.length;
  return (
    <div className="flex flex-col gap-5.5">
      <FilterGroup title="Category">
        {(every ? categories : withJobs).map((category) => <div key={category.id}>
          <FilterChoice label={category.name} count={category.count} checked={search.category === category.id} onToggle={() => onChange({ category: search.category === category.id ? "" : category.id, subcategory: "" })} />
          {search.category === category.id && chosen?.subcategories.map((sub) => { const found = count(facets?.subcategories, (row: { subcategory: string }) => row.subcategory === sub.id); return found === 0 && search.subcategory !== sub.id ? null
            : <FilterChoice key={sub.id} nested label={sub.name} count={found} checked={search.subcategory === sub.id} onToggle={() => onChange({ subcategory: search.subcategory === sub.id ? "" : sub.id })} />; })}</div>)}
        {empty > 0 && <button type="button" aria-expanded={every} onClick={() => setEvery(!every)} className="min-h-8.5 cursor-pointer text-left text-sm font-bold text-brand-700 hover:underline">{every ? "Show fewer" : `Show ${empty} without jobs`}</button>}
      </FilterGroup>
      <FilterGroup title="Job type">{JOB_TYPES.map(({ id, label }) => <FilterChoice key={id} label={label} checked={search.types.includes(id)} onToggle={() => onChange((now) => ({ types: toggled(now.types, id) }))}
        count={count(facets?.types, (row: { type: string }) => row.type === id)} />)}</FilterGroup>
      <FilterGroup title="Workplace">{WORK.map(({ id, label }) => <FilterChoice key={id} label={label} checked={search.work === id} onToggle={() => onChange({ work: search.work === id ? "" : id })}
        count={count(facets?.locationTypes, (row: { locationType: string }) => row.locationType === id)} />)}</FilterGroup>
      <FilterGroup title="Experience">{LEVELS.map(({ id, label }) => <FilterChoice key={id} label={label} checked={search.levels.includes(id)} onToggle={() => onChange((now) => ({ levels: toggled(now.levels, id) }))}
        count={count(facets?.experienceLevels, (row: { experienceLevel: string }) => row.experienceLevel === id)} />)}</FilterGroup>
      <PayRange min={search.min} max={search.max} onChange={onChange} />
      <Field id={`${id}-posted`} label="Date posted"><NativeSelect id={`${id}-posted`} value={search.posted} onChange={(event) => onChange({ posted: event.target.value })}><option value="">Any time</option>{POSTED.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</NativeSelect></Field>
      <Field id={`${id}-size`} label="Company size"><NativeSelect id={`${id}-size`} value={search.sizes.length > 1 ? "several" : search.sizes[0] || ""} onChange={(event) => onChange({ sizes: event.target.value ? [event.target.value] : [] })}><option value="">Any size</option>{search.sizes.length > 1 && <option value="several" disabled>{search.sizes.length} sizes</option>}{SIZES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</NativeSelect></Field>
    </div>
  );
}
