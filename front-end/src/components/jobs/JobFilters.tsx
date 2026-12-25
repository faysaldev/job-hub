"use client";

import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Checkbox } from "@/src/components/ui/checkbox";
import { jobCategories } from "@/src/lib/jobCategories";
import { JOB_TYPES, LEVELS, POSTED, SIZES, WORK, readPay, toggled, type JobSearch, type SearchChange } from "@/src/lib/jobSearch";
import type { SearchJobsData } from "@/src/redux/features/jobs/jobsApi";

interface JobFiltersProps {
  search: JobSearch;
  facets?: SearchJobsData["facets"];
  onChange: (change: SearchChange) => void;
  onReset: () => void;
  canReset: boolean;
}

const Section = ({ title, startOpen = true, children }: { title: string; startOpen?: boolean; children: React.ReactNode }) => {
  const [open, setOpen] = useState(startOpen);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <div className="border-b border-line pb-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-1 text-left">
        <span className="text-sm font-bold text-ink">{title}</span>
        <Icon size={16} className="text-ink-soft" aria-hidden="true" />
      </button>
      {open && <div className="mt-2.5 space-y-1" role="group" aria-label={title}>{children}</div>}
    </div>
  );
};

const Choice = ({ label, count, checked, onToggle, nested }: { label: string; count?: number; checked: boolean; onToggle: () => void; nested?: boolean }) => (
  <label className={`flex min-h-8 cursor-pointer items-center justify-between gap-2 rounded-lg px-1 py-1 transition-colors hover:bg-gray-50 ${nested ? "ml-5" : ""}`}>
    <span className="flex min-w-0 items-center gap-2">
      <Checkbox checked={checked} onCheckedChange={onToggle} aria-label={label}
        className="size-4 rounded-[4px] border-gray-400 data-[state=checked]:border-button data-[state=checked]:bg-button" />
      <span className="truncate text-sm font-medium text-ink">{label}</span>
    </span>
    {count !== undefined && (
      <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${checked ? "bg-green-100 text-green-800" : "bg-canvas text-ink-soft"}`}>{count}</span>
    )}
  </label>
);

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
  return (
    <form onSubmit={apply} noValidate className="space-y-2">
      <div className="flex items-end gap-2">
        <label className="flex-1 text-xs font-semibold text-ink-soft">From
          <Input inputMode="numeric" value={low} placeholder="Any" onChange={(event) => setLow(event.target.value)} className="mt-1.5 h-10 px-3 font-normal" /></label>
        <label className="flex-1 text-xs font-semibold text-ink-soft">To
          <Input inputMode="numeric" value={high} placeholder="Any" onChange={(event) => setHigh(event.target.value)} className="mt-1.5 h-10 px-3 font-normal" /></label>
        <Button type="submit">Apply</Button>
      </div>
      {problem && <p role="alert" className="text-xs text-red-700">{problem}</p>}
      <p className="text-xs text-ink-soft">US dollars per year. Jobs paid in other currencies are left out.</p>
    </form>
  );
};

export default function JobFilters({ search, facets, onChange, onReset, canReset }: JobFiltersProps) {
  const inCategory = (id: string) => facets?.categories.find((row) => row.category === id)?.count;
  const known = !!facets;
  const subcategories = jobCategories.find(({ id }) => id === search.category)?.subcategories || [];
  // Categories with jobs come first; the chosen one always stays in the list.
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: inCategory(id) || 0 }))
    .filter(({ id, count }) => !known || count > 0 || id === search.category).sort((a, b) => b.count - a.count);

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">Filters</h2>
        <button type="button" onClick={onReset} disabled={!canReset} className="rounded-full px-2 py-1 text-xs font-semibold text-brand hover:underline disabled:text-gray-400 disabled:no-underline">Clear all</button>
      </div>

      <Section title="Where you work">
        {WORK.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.work === id} onToggle={() => onChange({ work: search.work === id ? "" : id })}
            count={known ? facets.locationTypes?.find((row) => row.locationType === id)?.count || 0 : undefined} />
        ))}
      </Section>
      <Section title="Job type">
        {JOB_TYPES.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.types.includes(id)} onToggle={() => onChange((now) => ({ types: toggled(now.types, id) }))}
            count={known ? facets.types?.find((row) => row.type === id)?.count || 0 : undefined} />
        ))}
      </Section>
      <Section title="Experience">
        {LEVELS.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.levels.includes(id)} onToggle={() => onChange((now) => ({ levels: toggled(now.levels, id) }))}
            count={known ? facets.experienceLevels?.find((row) => row.experienceLevel === id)?.count || 0 : undefined} />
        ))}
      </Section>
      <Section title="Pay"><PayRange min={search.min} max={search.max} onChange={onChange} /></Section>
      <Section title="Date posted">
        <NativeSelect aria-label="Date posted" value={search.posted} onChange={(event) => onChange({ posted: event.target.value })}
         >
          <option value="">Any time</option>
          {POSTED.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </NativeSelect>
      </Section>
      <Section title="Category">
        <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
          {categories.map(({ id, name, count }) => (
            <div key={id}>
              <Choice label={name} count={known ? count : undefined} checked={search.category === id}
                onToggle={() => onChange({ category: search.category === id ? "" : id, subcategory: "" })} />
              {search.category === id && subcategories.map((sub) => (
                <Choice key={sub.id} nested label={sub.name} checked={search.subcategory === sub.id}
                  count={known ? facets.subcategories.find((row) => row.subcategory === sub.id)?.count || 0 : undefined}
                  onToggle={() => onChange({ subcategory: search.subcategory === sub.id ? "" : sub.id })} />
              ))}
            </div>
          ))}
          {!categories.length && <p className="text-xs text-ink-soft">No categories have matching jobs.</p>}
        </div>
      </Section>
      <Section title="Company size" startOpen={search.sizes.length > 0}>
        {SIZES.map(({ id, label }) => (
          <Choice key={id} label={label} checked={search.sizes.includes(id)} onToggle={() => onChange((now) => ({ sizes: toggled(now.sizes, id) }))} />
        ))}
      </Section>
    </div>
  );
}
