"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetSeekerProfileQuery, useUpdateSeekerProfileMutation } from "@/src/redux/features/seeker/seekerApi";
import type { JobSeekerProfile } from "@/src/types";

type Preferences = { expectedSalaryMin?: number; expectedSalaryCurrency?: string; locations?: string[]; willingToRelocate?: boolean };
export default function PreferencesForm() {
  const { data } = useGetSeekerProfileQuery();
  const [update, { isLoading }] = useUpdateSeekerProfileMutation();
  const saved = (data as unknown as { data?: { preferences?: Preferences } })?.data?.preferences;
  const [form, setForm] = useState({ salary: "", currency: "USD", locations: "", relocate: false });
  useEffect(() => { if (saved) setForm({ salary: saved.expectedSalaryMin ? String(saved.expectedSalaryMin) : "", currency: saved.expectedSalaryCurrency || "USD",
    locations: (saved.locations || []).join("; "), relocate: !!saved.willingToRelocate }); }, [saved]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await update({ preferences: { expectedSalaryMin: Number(form.salary) || 0, expectedSalaryCurrency: form.currency, willingToRelocate: form.relocate,
        locations: form.locations.split(";").map((place) => place.trim()).filter(Boolean) } } as Partial<JobSeekerProfile>).unwrap();
      toast.success("Preferences saved. Your matches are updated.");
    } catch (error) { toast.error(apiErrorMessage(error, "Could not save your preferences")); }
  };
  return <form onSubmit={save} className="space-y-4 self-start rounded-2xl border border-line bg-white shadow-sm p-5">
    <div><h2 className="font-semibold text-ink">What you are looking for</h2>
      <p className="mt-1 text-sm text-ink-soft">Only you can see this. Recruiters never see your expected pay.</p></div>
    <div className="grid grid-cols-[1fr_90px] gap-2">
      <label className="text-xs font-medium text-ink">Lowest yearly pay<Input className="mt-1.5" type="number" min="0" max="1000000000" value={form.salary} onChange={(event) => setForm({ ...form, salary: event.target.value })} /></label>
      <label className="text-xs font-medium text-ink">Currency<Input className="mt-1.5" required pattern="[A-Z]{3}" maxLength={3} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} /></label>
    </div>
    <label className="block text-xs font-medium text-ink">Other places you would work<Input className="mt-1.5" maxLength={300} placeholder="Dhaka, Bangladesh; Berlin, Germany" value={form.locations} onChange={(event) => setForm({ ...form, locations: event.target.value })} />
      <span className="mt-1 block font-normal text-ink-soft">Separate places with a semicolon.</span></label>
    <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="size-4" checked={form.relocate} onChange={(event) => setForm({ ...form, relocate: event.target.checked })} />I am willing to relocate</label>
    <Button disabled={isLoading || !saved && !data}>{isLoading ? "Saving…" : "Save preferences"}</Button>
  </form>;
}
