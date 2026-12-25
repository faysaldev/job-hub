"use client";
import { memo } from "react";
import dynamic from "next/dynamic";
import { Controller, useFieldArray, useFormContext, useFormState, type FieldPath } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { errorProps } from "@/src/components/feedback/FieldError";
import { DetailCard } from "@/src/components/public/DetailHeader";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import type { ProfileFormValues } from "@/src/types";

const MonthPicker = dynamic(() => import("./MonthPicker"), { ssr: false, loading: () => <Input disabled aria-label="Loading calendar" /> });
const KINDS = {
  experience: { title: "Work experience", add: "Add a job", none: "No work experience added yet.", name: ["title", "Job title", "Enter the job title"], place: ["company", "Company", "Enter the company"], current: "I work here now" },
  education: { title: "Education", add: "Add education", none: "No education added yet.", name: ["degree", "Degree or certificate", "Enter the degree"], place: ["institution", "School or university", "Enter the school"], current: "I study here now" },
} as const;
interface Entry { id: string; startDate?: string; endDate?: string; current?: boolean; title?: string; company?: string; degree?: string; institution?: string; description?: string }
const month = (value?: string) => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "";

/** Jobs or schools, one after another. */
const HistorySection = memo(({ kind, editing }: { kind: keyof typeof KINDS; editing: boolean }) => {
  const words = KINDS[kind], { control, register, watch } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  const { fields, append, remove } = useFieldArray({ control, name: kind });
  const rows = fields as unknown as Entry[], path = (index: number, key: string) => `${kind}.${index}.${key}` as FieldPath<ProfileFormValues>;
  const problem = (index: number, key: string) => (errors[kind]?.[index] as Record<string, { message?: string }> | undefined)?.[key]?.message;
  const add = () => append((kind === "experience" ? { id: crypto.randomUUID(), title: "", company: "", startDate: "", endDate: "", current: false, description: "" }
    : { id: crypto.randomUUID(), degree: "", institution: "", startDate: "", endDate: "", current: false }) as never);
  return (
    <DetailCard title={words.title}>
      {!rows.length && !editing && <p className="text-sm text-ink-soft">{words.none}</p>}
      <ul className={editing ? "space-y-4" : "divide-y divide-line"}>{rows.map((row, index) => {
        const id = `${kind}-${index}`, period = [month(row.startDate), row.current ? "now" : month(row.endDate)].filter(Boolean).join(" to ");
        if (!editing) return <li key={row.id} className="py-4 first:pt-0 last:pb-0"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="font-semibold text-ink">{row[words.name[0]]}</h3>{period && <span className="text-sm text-ink-soft">{period}</span>}</div>
          <p className="text-sm text-ink-soft">{row[words.place[0]]}</p>{row.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{row.description}</p>}</li>;
        return <li key={row.id} className="rounded-2xl bg-canvas p-4 sm:p-5"><div className="grid gap-4 sm:grid-cols-2">
          {[words.name, words.place].map(([key, label, missing]) => <Field key={key} id={`${id}-${key}`} label={label} error={problem(index, key)}>
            <Input id={`${id}-${key}`} {...register(path(index, key), { validate: (value) => !!String(value ?? "").trim() || missing })} {...errorProps(`${id}-${key}`, problem(index, key))} /></Field>)}
          {(["startDate", "endDate"] as const).map((key) => <Field key={key} id={`${id}-${key}`} label={key === "startDate" ? "From" : "Until"}>
            <Controller control={control} name={path(index, key)} render={({ field }) => <MonthPicker id={`${id}-${key}`} value={field.value as string} onChange={field.onChange} disabled={key === "endDate" && !!watch(path(index, "current"))} />} /></Field>)}
          <label className="flex items-center gap-2.5 text-sm text-ink sm:col-span-2"><input type="checkbox" {...register(path(index, "current"))} />{words.current}</label>
          {kind === "experience" && <Field id={`${id}-description`} label="What you did" className="sm:col-span-2"><Textarea id={`${id}-description`} {...register(path(index, "description"))} /></Field>}</div>
          <Button type="button" variant="ghost" size="sm" className="mt-3 text-destructive" onClick={() => remove(index)}><Trash2 />Remove</Button></li>; })}</ul>
      {editing && <Button type="button" variant="outline" className={rows.length ? "mt-4" : ""} onClick={add}><Plus />{words.add}</Button>}
    </DetailCard>
  );
});
HistorySection.displayName = "HistorySection";
export default HistorySection;
