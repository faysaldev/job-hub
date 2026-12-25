"use client";
import { Panel } from "@/src/components/public/blocks";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { errorProps } from "@/src/components/feedback/FieldError";
import { FUNDING_STAGES, type StartupProfile } from "@/src/lib/companyInsights";

/** Part of the company form: the names match the startup profile. */
export default function StartupFields({ startup, errors }: { startup?: StartupProfile | null; errors: Record<string, string> }) {
  const text = (name: Exclude<keyof StartupProfile, "stage" | "investors">, label: string, props: React.ComponentProps<"input">, hint?: string) =>
    <Field id={`startup-${name}`} label={label} hint={hint} error={errors[name]}><Input id={`startup-${name}`} name={name} defaultValue={startup?.[name] ?? ""} {...props} {...errorProps(`startup-${name}`, errors[name])} /></Field>;
  return <Panel title="Startup details" note="Shown on your public page. Leave a field empty to hide it.">
    <div className="grid gap-4 sm:grid-cols-3">{text("foundedYear", "Founded", { type: "number", min: 1900, max: new Date().getFullYear(), placeholder: "2019" })}
      <Field id="startup-stage" label="Funding"><NativeSelect id="startup-stage" name="stage" defaultValue={startup?.stage || ""}><option value="">Do not show</option>{Object.entries(FUNDING_STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
      {text("totalRaised", "Raised, in US dollars", { type: "number", min: 0, step: 1 })}</div>
    <div className="grid gap-4 sm:grid-cols-3">{text("equityMin", "Shares for staff, from %", { type: "number", min: 0, max: 100, step: "any" })}{text("equityMax", "Up to %", { type: "number", min: 0, max: 100, step: "any" })}{text("teamSize", "People on the team", { type: "number", min: 1 })}</div>
    {text("equityNote", "About those shares", { maxLength: 300, placeholder: "Yours after four years, a quarter after the first" })}
    <Field id="startup-investors" label="Investors" hint="Separate them with commas."><Input id="startup-investors" name="investors" defaultValue={startup?.investors?.join(", ") || ""} /></Field>
  </Panel>;
}
