"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { FUNDING_STAGES, startupFromForm, type StartupProfile } from "@/src/lib/companyInsights";
import { useUpdateCompanyMutation } from "@/src/redux/features/company/companyApi";
import { confirmAction } from "@/src/lib/confirm";

export default function StartupForm({ startup }: { startup?: StartupProfile | null }) {
  const [open, setOpen] = useState(!!startup);
  const [save, { isLoading }] = useUpdateCompanyMutation();
  const store = async (value: StartupProfile | null, message: string) => {
    try { await save({ startup: value }).unwrap(); toast.success(message); return true; }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "Unable to save the startup profile")); return false; }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void store(startupFromForm(Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value)]))), "Startup profile saved");
  };
  const number = (name: "totalRaised" | "foundedYear" | "teamSize" | "equityMin" | "equityMax", label: string, props: object) =>
    <label className={ui.label}>{label}<Input className="mt-1.5" type="number" name={name} defaultValue={startup?.[name] ?? ""} {...props} /></label>;
  return <section className={ui.card} aria-labelledby="startup-form"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="startup-form" className={ui.h2}>Startup profile</h2>
    <p className="text-sm text-ink-soft">Funding, team size and equity, shown on your public company page.</p></div>{!open && <Button variant="outline" type="button" onClick={() => setOpen(true)}>Add startup details</Button>}</div>
    {open && <form className="mt-4 space-y-4" onSubmit={submit}><div className="grid gap-4 sm:grid-cols-2">
      <label className={ui.label}>Funding stage<NativeSelect className="mt-1.5" name="stage" defaultValue={startup?.stage || "bootstrapped"}>{Object.entries(FUNDING_STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></label>
      {number("totalRaised", "Total raised (US dollars)", { min: 0, step: 1 })}{number("foundedYear", "Founded", { min: 1900, max: new Date().getFullYear() })}{number("teamSize", "People on the team", { min: 1 })}
      {number("equityMin", "Equity for new hires, from (%)", { min: 0, max: 100, step: "any" })}{number("equityMax", "Equity for new hires, up to (%)", { min: 0, max: 100, step: "any" })}</div>
      <label className={ui.label}>Investors <span className="font-normal text-ink-soft">(separate with commas)</span><Input name="investors" defaultValue={startup?.investors?.join(", ")} /></label>
      <label className={ui.label}>About your equity <span className="font-normal text-ink-soft">(optional)</span><Input name="equityNote" maxLength={300} placeholder="For example: four-year vesting with a one-year cliff" defaultValue={startup?.equityNote} /></label>
      <div className="flex gap-2"><Button disabled={isLoading}>Save startup profile</Button>
        <Button variant="outline" type="button" disabled={isLoading} onClick={async () => { if (!startup) setOpen(false); else if (await confirmAction({ title: "Remove the startup profile?", description: "Funding, team size and equity will no longer show on your public page.", confirmLabel: "Remove", danger: true }) && await store(null, "Startup profile removed")) setOpen(false); }}>{startup ? "Remove" : "Cancel"}</Button></div></form>}
  </section>;
}
