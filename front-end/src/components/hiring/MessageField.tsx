"use client";
import { useRef } from "react";
import { useGetTemplatesQuery } from "@/src/redux/features/hiring/hiringApi";

const PLACEHOLDERS = { candidate_name: "Candidate name", job_title: "Job title", company_name: "Company name" };
const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
/** Message text with placeholders, optionally started from a saved template. */
export default function MessageField({ id, value, onChange, withTemplates, required }: {
  id: string; value: string; onChange: (text: string) => void; withTemplates?: boolean; required?: boolean;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const { data: templates = [] } = useGetTemplatesQuery("message", { skip: !withTemplates });
  const insert = (name: string) => {
    const start = area.current?.selectionStart ?? value.length, end = area.current?.selectionEnd ?? value.length;
    onChange(`${value.slice(0, start)}{{${name}}}${value.slice(end)}`);
    area.current?.focus();
  };
  return <div className="space-y-2">
    {withTemplates && <select aria-label="Start from a message template" className={field} value=""
      onChange={(event) => { const chosen = templates.find((row) => row._id === event.target.value); if (chosen?.body) onChange(chosen.body); }}>
      <option value="">Use a message template…</option>
      {[["Your templates", false], ["Ready-made", true]].map(([label, builtIn]) => {
        const rows = templates.filter((row) => row.builtIn === builtIn);
        return rows.length > 0 && <optgroup key={String(label)} label={String(label)}>{rows.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</optgroup>;
      })}</select>}
    <label htmlFor={id} className="block text-sm font-medium text-slate-700">Message</label>
    <textarea id={id} ref={area} className={`${field} min-h-36`} maxLength={3000} required={required} value={value} onChange={(event) => onChange(event.target.value)} />
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">Insert:{Object.entries(PLACEHOLDERS).map(([name, label]) =>
      <button key={name} type="button" onClick={() => insert(name)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 font-medium text-[#163B5C] hover:bg-slate-50">{label}</button>)}</div>
  </div>;
}
