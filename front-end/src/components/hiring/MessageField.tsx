"use client";
import { useRef } from "react";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useGetTemplatesQuery } from "@/src/redux/features/hiring/hiringApi";

const PLACEHOLDERS = { candidate_name: "Name of the person", job_title: "Job", company_name: "Your company" };
/** Message text with words we fill in for each person, optionally started from a template. */
export default function MessageField({ id, value, onChange, withTemplates, required }: { id: string; value: string; onChange: (text: string) => void; withTemplates?: boolean; required?: boolean }) {
  const area = useRef<HTMLTextAreaElement>(null), { data: templates = [] } = useGetTemplatesQuery("message", { skip: !withTemplates });
  const insert = (name: string) => {
    const start = area.current?.selectionStart ?? value.length, end = area.current?.selectionEnd ?? value.length;
    onChange(`${value.slice(0, start)}{{${name}}}${value.slice(end)}`); area.current?.focus();
  };
  return <>
    {withTemplates && <Field id={`${id}-template`} label="Message from your templates"><NativeSelect id={`${id}-template`} value={templates.find((row) => row.body === value)?._id || ""} onChange={(event) => { const chosen = templates.find((row) => row._id === event.target.value); if (chosen?.body) onChange(chosen.body); }}>
      <option value="">Write your own</option>{([["Yours", false], ["Ready made", true]] as const).map(([label, builtIn]) => { const rows = templates.filter((row) => row.builtIn === builtIn); return rows.length > 0 && <optgroup key={label} label={label}>{rows.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</optgroup>; })}</NativeSelect></Field>}
    <Field id={id} label="Message"><Textarea id={id} rows={7} ref={area} maxLength={3000} required={required} value={value} onChange={(event) => onChange(event.target.value)} />
      <span className="flex flex-wrap items-center gap-1.5 pt-1 text-note text-ink-soft">We fill in for you:{Object.entries(PLACEHOLDERS).map(([name, label]) => <button key={name} type="button" onClick={() => insert(name)} className="min-h-7 cursor-pointer rounded-full bg-brand-100 px-2.5 text-label font-bold text-brand-700 hover:bg-brand-200">{label}</button>)}</span></Field>
  </>;
}
