"use client";

import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { useEffect, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/src/components/ui/checkbox";
import { jobCategories } from "@/src/lib/jobCategories";
import { JOB_TYPES, LEVELS, PAY_BANDS, POSTED, SIZES, WORK, payLabel, readPay, toggled, type JobSearch, type SearchChange } from "@/src/lib/jobSearch";
import type { SearchJobsData } from "@/src/redux/features/jobs/jobsApi";

interface JobFiltersProps {
  search: JobSearch;
  facets?: SearchJobsData["facets"];
  onChange: (change: SearchChange) => void;
  onReset: () => void;
  canReset: boolean;
}

/** `chosen` is how many options of this part narrow the list. Zero hides the clear button. */
const Section = ({ title, chosen, onClear, startOpen = true, children }: { title: string; chosen: number; onClear: () => void; startOpen?: boolean; children: React.ReactNode }) => {
  const [open, setOpen] = useState(startOpen), id = useId();
  return (
    <div className="border-t border-line py-4">
      <div className="flex items-center gap-2">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-8 flex-1 items-center gap-2 text-left text-sm font-semibold text-ink">{title}
          {chosen > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand text-xs text-white"><span className="sr-only">Chosen: </span>{chosen}</span>}
          <ChevronDown className={`ml-auto size-4 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" /></button>
        {chosen > 0 && <button type="button" onClick={onClear} aria-label={`Clear ${title.toLowerCase()}`} className="min-h-8 text-xs font-semibold text-brand hover:underline">Clear</button>}
      </div>
      <div id={id} hidden={!open} className="mt-1.5" role="group" aria-label={title}>{children}</div>
    </div>
  );
};

const row = (on: boolean, off?: boolean) => `flex min-h-10 items-center gap-3 rounded-xl px-2.5 text-sm transition-colors ${on ? "bg-brand-50 font-medium text-brand-800" : off ? "text-gray-500" : "text-ink hover:bg-canvas"} ${off ? "" : "cursor-pointer"}`;
const Count = ({ value }: { value?: number }) => value === undefined ? null : <span aria-hidden="true" className="ml-auto text-xs tabular-nums text-ink-soft">{value}</span>;

/** Several may be ticked. One that would find nothing cannot be. */
const Choice = ({ label, count, checked, onToggle, nested }: { label: string; count?: number; checked: boolean; onToggle: () => void; nested?: boolean }) => {
  const off = count === 0 && !checked;
  return (
    <label className={`${row(checked, off)} ${nested ? "ml-6" : ""}`}>
      <Checkbox checked={checked} disabled={off} onCheckedChange={onToggle} aria-label={count === undefined ? label : `${label}, ${count} ${count === 1 ? "job" : "jobs"}`} className="size-4.5 rounded-[4px] border-gray-400 data-[state=checked]:border-brand data-[state=checked]:bg-brand" />
      <span className="min-w-0 truncate">{label}</span><Count value={count} />
    </label>
  );
};
/** Only one of these can be chosen. */
const Pick = ({ name, label, count, checked, onPick }: { name: string; label: string; count?: number; checked: boolean; onPick: () => void }) => {
  const off = count === 0 && !checked;
  return <label className={row(checked, off)}><input type="radio" name={name} checked={checked} disabled={off} onChange={onPick} className="shrink-0" /><span className="min-w-0 truncate">{label}</span><Count value={count} /></label>;
};

const boxText = (value?: number) => value ? value.toLocaleString("en-US") : "";

const PayRange = ({ min, max, onChange }: { min?: number; max?: number; onChange: JobFiltersProps["onChange"] }) => {
  const [low, setLow] = useState(boxText(min));
  const [high, setHigh] = useState(boxText(max));
  const [problem, setProblem] = useState("");
  useEffect(() => { setLow(boxText(min)); setHigh(boxText(max)); setProblem(""); }, [min, max]);

  const apply = (event: React.FormEvent) => {
    event.preventDefault();
    const from = readPay(low), to = readPay(high);
    if ((low.trim() && !from) || (high.trim() && !to)) { setProblem("Enter amounts such as 50000 or 50k."); return; }
    if (from && to && from > to) { setProblem("The lowest amount is higher than the highest."); return; }
    setProblem("");
    onChange({ min: from, max: to });
  };
  const name = useId(), band = PAY_BANDS.findIndex((one) => one.min === min && one.max === max);
  return (<>
    <Pick name={name} label="Any pay" checked={!min && !max} onPick={() => onChange({ min: undefined, max: undefined })} />
    {PAY_BANDS.map((one, index) => <Pick key={index} name={name} label={payLabel(one.min, one.max)} checked={band === index} onPick={() => onChange(one)} />)}
    <form onSubmit={apply} noValidate className="mt-3 space-y-2 px-2.5">
      <div className="flex items-end gap-2">
        <label className="flex-1 text-xs font-semibold text-ink-soft">From
          <Input inputMode="numeric" value={low} placeholder="Any" onChange={(event) => setLow(event.target.value)} className="mt-1.5 h-10 px-3 font-normal" /></label>
        <label className="flex-1 text-xs font-semibold text-ink-soft">To
          <Input inputMode="numeric" value={high} placeholder="Any" onChange={(event) => setHigh(event.target.value)} className="mt-1.5 h-10 px-3 font-normal" /></label>
        <Button type="submit" variant="outline" aria-label="Use these amounts">Set</Button>
      </div>
      {problem && <p role="alert" className="text-xs text-destructive">{problem}</p>}
      <p className="text-xs text-ink-soft">US dollars per year. Jobs paid in other currencies are left out.</p>
    </form>
  </>);
};

export default function JobFilters({ search, facets, onChange, onReset, canReset }: JobFiltersProps) {
  const group = useId();
  const inCategory = (id: string) => facets?.categories.find((row) => row.category === id)?.count;
  const known = !!facets;
  const subcategories = jobCategories.find(({ id }) => id === search.category)?.subcategories || [];
  // Categories with jobs come first.
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: known ? inCategory(id) || 0 : undefined })).sort((a, b) => (b.count || 0) - (a.count || 0));
  const [everyCategory, setEveryCategory] = useState(false);
  const withJobs = categories.filter(({ id, count }) => count !== 0 || id === search.category), empty = categories.length - withJobs.length;
  const chooseCategory = (category: string) => onChange({ category, subcategory: "" });

  return (
    <div className="w-full">
      <div className="flex min-h-9 items-center justify-between pb-3">
        <h2 className="text-lg font-semibold text-ink">Filters</h2>
        {canReset && <button type="button" onClick={onReset} className="text-sm font-semibold text-brand hover:underline">Clear all</button>}
      </div>
      <Section title="Category" chosen={search.category ? 1 : 0} onClear={() => chooseCategory("")}>
        <Pick name={`${group}-category`} label="All categories" checked={!search.category} onPick={() => chooseCategory("")} />
        {(everyCategory ? categories : withJobs).map(({ id, name, count }) => (
          <div key={id}>
            <Pick name={`${group}-category`} label={name} count={count} checked={search.category === id} onPick={() => chooseCategory(id)} />
            {search.category === id && subcategories.map((sub) => (known && !facets.subcategories.some((row) => row.subcategory === sub.id && row.count) && search.subcategory !== sub.id) ? null : (
              <Choice key={sub.id} nested label={sub.name} checked={search.subcategory === sub.id}
                count={known ? facets.subcategories.find((row) => row.subcategory === sub.id)?.count || 0 : undefined}
                onToggle={() => onChange({ subcategory: search.subcategory === sub.id ? "" : sub.id })} />))}
          </div>))}
        {empty > 0 && <button type="button" aria-expanded={everyCategory} onClick={() => setEveryCategory(!everyCategory)} className="min-h-9 px-2.5 text-sm font-semibold text-brand hover:underline">{everyCategory ? "Show fewer" : `Show ${empty} more without jobs`}</button>}
      </Section>
      <Section title="Job type" chosen={search.types.length} onClear={() => onChange({ types: [] })}>
        {JOB_TYPES.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.types.includes(id)} onToggle={() => onChange((now) => ({ types: toggled(now.types, id) }))}
            count={known ? facets.types?.find((row) => row.type === id)?.count || 0 : undefined} />))}
      </Section>
      <Section title="Workplace" chosen={search.work ? 1 : 0} onClear={() => onChange({ work: "" })}>
        <Pick name={`${group}-work`} label="Anywhere" checked={!search.work} onPick={() => onChange({ work: "" })} />
        {WORK.map(({ id, label }) => (
          <Pick key={id} name={`${group}-work`} label={label} checked={search.work === id} onPick={() => onChange({ work: id })}
            count={known ? facets.locationTypes?.find((row) => row.locationType === id)?.count || 0 : undefined} />))}
      </Section>
      <Section title="Experience" chosen={search.levels.length} onClear={() => onChange({ levels: [] })}>
        {LEVELS.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.levels.includes(id)} onToggle={() => onChange((now) => ({ levels: toggled(now.levels, id) }))}
            count={known ? facets.experienceLevels?.find((row) => row.experienceLevel === id)?.count || 0 : undefined} />))}
      </Section>
      <Section title="Pay" chosen={search.min || search.max ? 1 : 0} onClear={() => onChange({ min: undefined, max: undefined })} startOpen={!!(search.min || search.max)}>
        <PayRange min={search.min} max={search.max} onChange={onChange} />
      </Section>
      <Section title="Date posted" chosen={search.posted ? 1 : 0} onClear={() => onChange({ posted: "" })} startOpen={!!search.posted}>
        {[{ id: "", label: "Any time" }, ...POSTED].map(({ id, label }) => <Pick key={id} name={`${group}-posted`} label={label} checked={search.posted === id} onPick={() => onChange({ posted: id })} />)}
      </Section>
      <Section title="Company size" chosen={search.sizes.length} onClear={() => onChange({ sizes: [] })} startOpen={search.sizes.length > 0}>
        {SIZES.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.sizes.includes(id)} onToggle={() => onChange((now) => ({ sizes: toggled(now.sizes, id) }))} />))}
      </Section>
    </div>
  );
}
