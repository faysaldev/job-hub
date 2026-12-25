"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { useGetAllCompaniesQuery } from "@/src/redux/features/company/companyApi";

export interface PickedCompany { _id: string; companyName?: string; companyLogo?: string; companyLocation?: string }
/** Finds a company by its name. Choosing one hands it over and empties the field. */
export default function CompanyPicker({ id, label, hint, skip = [], disabled, autoFocus, onPick }: { id: string; label: string; hint?: string; skip?: string[]; disabled?: boolean; autoFocus?: boolean; onPick: (company: PickedCompany) => void }) {
  const [text, setText] = useState(""), words = useDebouncedValue(text.trim(), 300), ready = words.length >= 2 && text.trim().length >= 2;
  const { currentData, isFetching, isError } = useGetAllCompaniesQuery({ search: words, limit: 6 }, { skip: !ready });
  const rows = ((currentData?.data?.companies || []) as PickedCompany[]).filter((row) => !skip.includes(row._id));
  return <div className="flex flex-col gap-2"><Field id={id} label={label} hint={hint}><div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-gray-400" />
      <Input id={id} type="search" autoComplete="off" maxLength={120} autoFocus={autoFocus} disabled={disabled} className="pl-11" placeholder="Company name" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} /></div></Field>
    {ready && <div role="status">{rows.length ? <ul aria-label="Companies found" className="divide-y divide-line overflow-hidden rounded-xl border border-line">{rows.map((row) => <li key={row._id}><button type="button" onClick={() => { onPick(row); setText(""); }} className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left hover:bg-gray-50">
      <CompanyLogo name={row.companyName || "Company"} src={row.companyLogo} className="size-9" /><span className="min-w-0"><span className="block truncate text-field font-bold text-ink">{row.companyName}</span>{row.companyLocation && <span className="block truncate text-note text-ink-soft">{row.companyLocation}</span>}</span></button></li>)}</ul>
      : <p className="text-note text-ink-soft">{isError ? "The search did not work. Please try again." : isFetching || !currentData ? "Searching…" : "No company with this name is on JobHub."}</p>}</div>}</div>;
}
