"use client";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useRef } from "react";
import { useGetTemplatesQuery } from "@/src/redux/features/hiring/hiringApi";

const PLACEHOLDERS = { candidate_name: "Candidate name", job_title: "Job title", company_name: "Company name" };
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
    {withTemplates && <NativeSelect aria-label="Start from a message template" value=""
      onChange={(event) => { const chosen = templates.find((row) => row._id === event.target.value); if (chosen?.body) onChange(chosen.body); }}>
      <option value="">Use a message template…</option>
      {[["Your templates", false], ["Ready-made", true]].map(([label, builtIn]) => {
        const rows = templates.filter((row) => row.builtIn === builtIn);
        return rows.length > 0 && <optgroup key={String(label)} label={String(label)}>{rows.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</optgroup>;
      })}</NativeSelect>}
    <label htmlFor={id} className="block text-sm font-medium text-ink">Message</label>
    <Textarea className="min-h-36" id={id} ref={area} maxLength={3000} required={required} value={value} onChange={(event) => onChange(event.target.value)} />
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">Insert:{Object.entries(PLACEHOLDERS).map(([name, label]) =>
      <Button variant="outline" key={name} type="button" onClick={() => insert(name)}>{label}</Button>)}</div>
  </div>;
}
