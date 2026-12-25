"use client";
import { memo } from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { LEVEL_WORDS, PLACE_WORDS } from "@/src/lib/profileWords";
import type { ProfileFormValues } from "@/src/types";

export const LogisticsSection = memo(() => {
  const { register } = useFormContext<ProfileFormValues>();
  return <Panel title="Work details"><Field id="totalExperience" label="Years of experience"><Input id="totalExperience" placeholder="5 years" {...register("totalExperience")} /></Field>
    {([["experienceLevel", "Level", LEVEL_WORDS], ["jobType", "Wants to work", PLACE_WORDS]] as const).map(([name, label, words]) => <Field key={name} id={name} label={label}><NativeSelect id={name} {...register(name)}><option value="">Choose</option>{Object.entries(words).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</NativeSelect></Field>)}</Panel>;
});
LogisticsSection.displayName = "LogisticsSection";

export const ProjectsSection = memo(() => {
  const { register, control } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  const { fields, prepend, remove } = useFieldArray({ control, name: "recentProjects" });
  return <Panel title="Projects" action={<Button type="button" variant="outline" onClick={() => prepend({ project_name: "", description: "", live_url: "" })}><Plus />Add a project</Button>}>
    {!fields.length && <p className="text-field text-ink-soft">Profiles with a project give employers more to ask about.</p>}
    {fields.length > 0 && <ul className="divide-y divide-line *:py-6 *:first:pt-0 *:last:pb-0">{fields.map((field, index) => { const id = `recentProjects-${index}`, wrong = errors.recentProjects?.[index]; return <li key={field.id} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2"><Field id={`${id}-name`} label="Project name" error={wrong?.project_name?.message}><Input id={`${id}-name`} {...register(`recentProjects.${index}.project_name`, { validate: (value) => !!value.trim() || "Enter the project name" })} {...errorProps(`${id}-name`, wrong?.project_name?.message)} /></Field>
        <Field id={`${id}-link`} label="Link" error={wrong?.live_url?.message}><Input id={`${id}-link`} placeholder="https://" {...register(`recentProjects.${index}.live_url`)} {...errorProps(`${id}-link`, wrong?.live_url?.message)} /></Field></div>
      <Field id={`${id}-text`} label="What it is" error={wrong?.description?.message}><Textarea id={`${id}-text`} rows={3} {...register(`recentProjects.${index}.description`, { validate: (value) => !!value.trim() || "Describe the project" })} {...errorProps(`${id}-text`, wrong?.description?.message)} /></Field>
      <Button type="button" variant="danger" className="self-start" aria-label={`Remove project ${index + 1}`} onClick={() => remove(index)}><Trash2 />Remove</Button></li>; })}</ul>}
  </Panel>;
});
ProjectsSection.displayName = "ProjectsSection";

const NETWORKS = [["linkedin", "LinkedIn"], ["github", "GitHub"], ["twitter", "X"]] as const;
export const LinksSection = memo(() => {
  const { register, control } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  return <Panel title="Links">{NETWORKS.map(([key, label]) => { const problem = errors.socialProfiles?.[key]?.message; return (
    <Field key={key} id={key} label={label} error={problem}><Input id={key} placeholder="https://" {...register(`socialProfiles.${key}`)} {...errorProps(key, problem)} /></Field>); })}
    <Field id="website" label="Website" error={errors.website?.message}><Input id="website" placeholder="https://" {...register("website")} {...errorProps("website", errors.website?.message)} /></Field></Panel>;
});
LinksSection.displayName = "LinksSection";
