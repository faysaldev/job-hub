"use client";
import { memo } from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { errorProps } from "@/src/components/feedback/FieldError";
import { DetailCard } from "@/src/components/public/DetailHeader";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { webAddress } from "@/src/lib/profileRules";
import type { ProfileFormValues } from "@/src/types";

const CHOICES = {
  experienceLevel: { label: "Level", options: { "entry-level": "Entry level", "mid-level": "Mid level", "senior-level": "Senior level", expert: "Expert" } },
  availability: { label: "Can start", options: { immediately: "Right away", "1-week": "In 1 week", "2-weeks": "In 2 weeks", "1-month": "In 1 month" } },
  jobType: { label: "Where to work", options: { remote: "Remote", onsite: "On site", hybrid: "Hybrid" } },
} as const;

export const LogisticsSection = memo(({ editing }: { editing: boolean }) => {
  const { register, watch } = useFormContext<ProfileFormValues>(), names = Object.keys(CHOICES) as Array<keyof typeof CHOICES>;
  if (!editing) return <DetailCard title="Work details"><dl className="space-y-3 text-sm">{[["Experience", watch("totalExperience")], ...names.map((name) => [CHOICES[name].label, (CHOICES[name].options as Record<string, string>)[watch(name)]])].map(([label, value]) =>
    <div key={label} className="flex justify-between gap-4"><dt className="text-ink-soft">{label}</dt><dd className="text-right font-medium text-ink">{value || "Not given"}</dd></div>)}</dl></DetailCard>;
  return <DetailCard title="Work details"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
    <Field id="totalExperience" label="Experience"><Input id="totalExperience" placeholder="5 years" {...register("totalExperience")} /></Field>
    {names.map((name) => <Field key={name} id={name} label={CHOICES[name].label}><NativeSelect id={name} {...register(name)}><option value="">Choose</option>{Object.entries(CHOICES[name].options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>)}</div></DetailCard>;
});
LogisticsSection.displayName = "LogisticsSection";

export const ProjectsSection = memo(({ editing }: { editing: boolean }) => {
  const { register, control } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  const { fields, append, remove } = useFieldArray({ control, name: "recentProjects" });
  return (
    <DetailCard title="Projects">
      {!fields.length && !editing && <p className="text-sm text-ink-soft">No projects added yet.</p>}
      <ul className="grid gap-4 xl:grid-cols-2">{fields.map((field, index) => { const id = `recentProjects-${index}`, wrong = errors.recentProjects?.[index], link = webAddress(field.live_url); return editing ? (
        <li key={field.id} className="space-y-4 rounded-2xl bg-canvas p-4 sm:p-5">
          <Field id={`${id}-name`} label="Project name" error={wrong?.project_name?.message}><Input id={`${id}-name`} {...register(`recentProjects.${index}.project_name`, { validate: (value) => !!value.trim() || "Enter the project name" })} {...errorProps(`${id}-name`, wrong?.project_name?.message)} /></Field>
          <Field id={`${id}-text`} label="What it is" error={wrong?.description?.message}><Textarea id={`${id}-text`} {...register(`recentProjects.${index}.description`, { validate: (value) => !!value.trim() || "Describe the project" })} {...errorProps(`${id}-text`, wrong?.description?.message)} /></Field>
          <Field id={`${id}-link`} label="Link" error={wrong?.live_url?.message}><Input id={`${id}-link`} placeholder="https://" {...register(`recentProjects.${index}.live_url`)} {...errorProps(`${id}-link`, wrong?.live_url?.message)} /></Field>
          <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => remove(index)}><Trash2 />Remove</Button></li>
      ) : <li key={field.id} className="rounded-2xl border border-line p-5"><h3 className="font-semibold text-ink">{field.project_name}</h3><p className="mt-2 text-sm leading-6 text-ink-soft">{field.description}</p>
        {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">Open project<ExternalLink aria-hidden="true" className="size-3.5" /></a>}</li>; })}</ul>
      {editing && <Button type="button" variant="outline" className={fields.length ? "mt-4" : ""} onClick={() => append({ project_name: "", description: "", live_url: "" })}><Plus />Add a project</Button>}
    </DetailCard>
  );
});
ProjectsSection.displayName = "ProjectsSection";

const NETWORKS = [["linkedin", "LinkedIn"], ["github", "GitHub"], ["twitter", "X"]] as const;
export const SocialLinksSection = memo(({ editing }: { editing: boolean }) => {
  const { register, watch, control } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  return <DetailCard title="Online profiles">{editing ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">{NETWORKS.map(([key, label]) => { const problem = errors.socialProfiles?.[key]?.message; return (
      <Field key={key} id={key} label={label} error={problem}><Input id={key} placeholder="Link or user name" {...register(`socialProfiles.${key}`)} {...errorProps(key, problem)} /></Field>); })}</div>
    : <dl className="space-y-3 text-sm">{NETWORKS.map(([key, label]) => <div key={key} className="flex justify-between gap-4"><dt className="shrink-0 text-ink-soft">{label}</dt><dd className="min-w-0 truncate font-medium text-ink">{watch(`socialProfiles.${key}`) || "Not given"}</dd></div>)}</dl>}</DetailCard>;
});
SocialLinksSection.displayName = "SocialLinksSection";
