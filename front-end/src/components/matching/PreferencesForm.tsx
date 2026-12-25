"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Panel } from "@/src/components/public/blocks";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useSeekerProfile, type OwnProfile } from "@/src/hooks/useSeekerProfile";
import { apiErrorMessage } from "@/src/lib/apiErrors";

/** "Dhaka, Berlin" or, for places that have a comma themselves, "Dhaka, Bangladesh; Berlin, Germany". */
const readPlaces = (text: string) => text.split(text.includes(";") ? ";" : ",").map((place) => place.trim()).filter(Boolean).slice(0, 12);
const showPlaces = (places: string[] = []) => places.join(places.some((place) => place.includes(",")) ? "; " : ", ");

export default function PreferencesForm() {
  const { profile, missing, saving, save } = useSeekerProfile();
  if (!profile && !missing) return <Panel title="What you look for"><Skeleton className="h-60" /></Panel>;
  return <Fields key={profile?._id || "new"} profile={profile} saving={saving} save={save} />;
}
function Fields({ profile, saving, save }: { profile?: OwnProfile; saving: boolean; save: ReturnType<typeof useSeekerProfile>["save"] }) {
  const saved = profile?.preferences;
  const [form, setForm] = useState({ salary: saved?.expectedSalaryMin ? String(saved.expectedSalaryMin) : "", currency: saved?.expectedSalaryCurrency || "USD", places: showPlaces(saved?.locations), workplace: profile?.jobType || "", relocate: !!saved?.willingToRelocate });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await save({ jobType: form.workplace, preferences: { expectedSalaryMin: Number(form.salary) || 0, expectedSalaryCurrency: form.currency, willingToRelocate: form.relocate, locations: readPlaces(form.places) } });
      toast.success("Saved. Your jobs are sorted again.");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "This was not saved. Please try again.")); }
  };
  return <Panel title="What you look for" note="Only you see this."><form className="flex flex-col gap-4" onSubmit={submit}>
    <div className="grid grid-cols-[minmax(0,1fr)_84px] gap-2.5"><Field id="want-pay" label="Lowest yearly pay"><Input id="want-pay" type="number" min={0} max={1_000_000_000} value={form.salary} onChange={(event) => setForm({ ...form, salary: event.target.value })} /></Field>
      <Field id="want-currency" label="Currency"><Input id="want-currency" required pattern="[A-Z]{3}" title="Three letters, such as USD" maxLength={3} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} /></Field></div>
    <Field id="want-places" label="Places"><Input id="want-places" maxLength={300} placeholder="Dhaka, Berlin" value={form.places} onChange={(event) => setForm({ ...form, places: event.target.value })} /></Field>
    <Field id="want-work" label="Workplace"><NativeSelect id="want-work" value={form.workplace} onChange={(event) => setForm({ ...form, workplace: event.target.value })}><option value="">Any</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On site</option></NativeSelect></Field>
    <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><Checkbox checked={form.relocate} onCheckedChange={(checked) => setForm({ ...form, relocate: checked === true })} />I would move for the right job</label>
    <Button className="w-full" loading={saving}>Save</Button></form></Panel>;
}
