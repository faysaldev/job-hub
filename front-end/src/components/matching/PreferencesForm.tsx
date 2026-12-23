"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetSeekerProfileQuery, useUpdateSeekerProfileMutation } from "@/src/redux/features/seeker/seekerApi";
import type { JobSeekerProfile } from "@/src/types";

type Preferences = { expectedSalaryMin?: number; expectedSalaryCurrency?: string; locations?: string[]; willingToRelocate?: boolean };
const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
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
  return <form onSubmit={save} className="space-y-4 self-start rounded-xl border border-[#d9e3ea] bg-white p-5">
    <div><h2 className="font-semibold text-[#163B5C]">What you are looking for</h2>
      <p className="mt-1 text-sm text-slate-600">Only you can see this. Recruiters never see your expected pay.</p></div>
    <div className="grid grid-cols-[1fr_90px] gap-2">
      <label className="text-xs font-medium text-slate-700">Lowest yearly pay<input type="number" min="0" max="1000000000" className={input} value={form.salary} onChange={(event) => setForm({ ...form, salary: event.target.value })} /></label>
      <label className="text-xs font-medium text-slate-700">Currency<input required pattern="[A-Z]{3}" maxLength={3} className={input} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} /></label>
    </div>
    <label className="block text-xs font-medium text-slate-700">Other places you would work<input className={input} maxLength={300} placeholder="Dhaka, Bangladesh; Berlin, Germany" value={form.locations} onChange={(event) => setForm({ ...form, locations: event.target.value })} />
      <span className="mt-1 block font-normal text-slate-500">Separate places with a semicolon.</span></label>
    <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 accent-[#163B5C]" checked={form.relocate} onChange={(event) => setForm({ ...form, relocate: event.target.checked })} />I am willing to relocate</label>
    <button disabled={isLoading || !saved && !data} className="rounded-lg bg-[#163B5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315c7b] disabled:opacity-50">{isLoading ? "Saving…" : "Save preferences"}</button>
  </form>;
}
