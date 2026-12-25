"use client";
import { memo } from "react";
import dynamic from "next/dynamic";
import { Controller, useFieldArray, useFormContext, useFormState, type FieldPath } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import type { ProfileFormValues } from "@/src/types";

const MonthPicker = dynamic(() => import("./MonthPicker"), { ssr: false, loading: () => <Input disabled aria-label="Loading calendar" /> });
const KINDS = {
  experience: { title: "Work experience", add: "Add a job", none: "No jobs yet. Employers read this part first.", name: ["title", "Job title", "Enter the job title"], place: ["company", "Company", "Enter the company"], current: "I work here now" },
  education: { title: "Education", add: "Add a school", none: "No school added yet.", name: ["degree", "Degree or certificate", "Enter the degree"], place: ["institution", "School or university", "Enter the school"], current: "I study here now" },
} as const;

/** Jobs or schools, one after another. */
const HistorySection = memo(({ kind }: { kind: keyof typeof KINDS }) => {
  const words = KINDS[kind], { control, register, watch } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  const { fields, prepend, remove } = useFieldArray({ control, name: kind });
  const path = (index: number, key: string) => `${kind}.${index}.${key}` as FieldPath<ProfileFormValues>;
  const problem = (index: number, key: string) => (errors[kind]?.[index] as Record<string, { message?: string }> | undefined)?.[key]?.message;
  // The newest one stands first, as on the profile.
  const add = () => prepend((kind === "experience" ? { id: crypto.randomUUID(), title: "", company: "", startDate: "", endDate: "", current: false, description: "" }
    : { id: crypto.randomUUID(), degree: "", institution: "", startDate: "", endDate: "", current: false }) as never);
  return <Panel title={words.title} action={<Button type="button" variant="outline" onClick={add}><Plus />{words.add}</Button>}>
    {!fields.length && <p className="text-field text-ink-soft">{words.none}</p>}
    {fields.length > 0 && <ul className="divide-y divide-line *:py-6 *:first:pt-0 *:last:pb-0">{fields.map((row, index) => { const id = `${kind}-${index}`, now = !!watch(path(index, "current")); return <li key={row.id} className="flex flex-col gap-4"><div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
      {[words.name, words.place].map(([key, label, missing]) => <Field key={key} id={`${id}-${key}`} label={label} error={problem(index, key)}>
        <Input id={`${id}-${key}`} {...register(path(index, key), { validate: (value) => !!String(value ?? "").trim() || missing })} {...errorProps(`${id}-${key}`, problem(index, key))} /></Field>)}
      {(["startDate", "endDate"] as const).map((key) => <Field key={key} id={`${id}-${key}`} label={key === "startDate" ? "From" : "To"} error={problem(index, key)}>
        <Controller control={control} name={path(index, key)} render={({ field }) => key === "endDate" && now ? <Input id={`${id}-${key}`} disabled placeholder="Now" /> : <MonthPicker id={`${id}-${key}`} value={field.value as string} onChange={field.onChange} />} /></Field>)}</div>
      <label className="flex min-h-8 items-center gap-2.5 text-field font-medium text-ink"><input type="checkbox" className="size-5 accent-brand" {...register(path(index, "current"))} />{words.current}</label>
      {kind === "experience" && <Field id={`${id}-description`} label="What you did"><Textarea id={`${id}-description`} rows={3} {...register(path(index, "description"))} /></Field>}
      <Button type="button" variant="danger" className="self-start" aria-label={`Remove ${kind === "experience" ? "job" : "school"} ${index + 1}`} onClick={() => remove(index)}><Trash2 />Remove</Button></li>; })}</ul>}
  </Panel>;
});
HistorySection.displayName = "HistorySection";
export default HistorySection;
