"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { BellPlus, BriefcaseBusiness, Clock, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Rows } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { jobWord } from "@/src/lib/jobPresentation";
import { readSearch, searchPath } from "@/src/lib/jobSearch";
import { useCreateSavedSearchMutation, useDeleteSavedSearchMutation, useGetSavedSearchesQuery, useUpdateSavedSearchMutation, type SavedSearch } from "@/src/redux/features/savedJobs/savedJobsApi";

const words = ({ filters: { q, category, location, type, locationType } }: SavedSearch) => [q, category, type && jobWord(type), locationType && jobWord(locationType), location].filter(Boolean).join(", ") || "Every new job";
const jobsFor = ({ filters: { q, category, location, type, locationType } }: SavedSearch) => searchPath(readSearch(new URLSearchParams(Object.entries({ s: q, category, location, type, work: locationType }).filter((entry): entry is [string, string] => !!entry[1]))));

export default function CandidateAlerts() { return <WorkspaceShell role="seeker"><Alerts /></WorkspaceShell>; }
function Alerts() {
  const { data, isLoading, isError, refetch } = useGetSavedSearchesQuery(undefined, { refetchOnMountOrArgChange: true }), rows = data?.data || [];
  const [update, { isLoading: changing }] = useUpdateSavedSearchMutation(), [remove] = useDeleteSavedSearchMutation();
  const pause = async (search: SavedSearch) => {
    try { await update({ id: search._id, body: { alertsEnabled: !search.alertsEnabled } }).unwrap(); toast.success(search.alertsEnabled ? "Paused. We do not write to you about this search." : "Turned on"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The alert was not changed")); }
  };
  const drop = async (search: SavedSearch) => {
    if (!await confirmAction({ title: `Delete "${search.name}"?`, description: "You no longer hear about new jobs for this search.", confirmLabel: "Delete", danger: true })) return;
    try { await remove(search._id).unwrap(); toast.success("Alert deleted"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The alert was not deleted")); }
  };
  return <div className="flex flex-col gap-6"><PageHeader title="Search alerts">We write to you when a new job fits one of these searches.</PageHeader>
    <Columns main={<Panel title="Your alerts">{isLoading || isError ? <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your alerts" />
      : !rows.length ? <p className="text-field text-ink-soft">No alerts yet. Make one here, or save a search on the jobs page.</p>
      : <Rows>{rows.map((search) => { const count = search.newThisWeek || 0; return <li key={search._id} className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-[1_1_260px] space-y-1"><h3 className="text-prose leading-snug font-bold wrap-break-word text-ink">{search.name}</h3><Facts items={[[SlidersHorizontal, words(search)], [Clock, search.frequency === "weekly" ? "Once a week" : "Every day"],
          [BriefcaseBusiness, !search.alertsEnabled ? "Paused" : count ? `${count} new this week` : "No new jobs this week"]]} /></div>
        <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href={jobsFor(search)} aria-label={`See jobs for ${search.name}`}>See jobs</Link></Button><Button variant="outline" disabled={changing} aria-label={`${search.alertsEnabled ? "Pause" : "Turn on"} ${search.name}`} onClick={() => void pause(search)}>{search.alertsEnabled ? "Pause" : "Turn on"}</Button>
          <Button variant="outline" size="icon" aria-label={`Delete ${search.name}`} onClick={() => void drop(search)}><Trash2 /></Button></div></li>; })}</Rows>}</Panel>} side={<NewAlert />} /></div>;
}
function NewAlert() {
  const empty = { name: "", q: "", location: "", frequency: "daily" as SavedSearch["frequency"] }, [form, setForm] = useState(empty), [create, { isLoading }] = useCreateSavedSearchMutation();
  const save = async (event: FormEvent) => {
    event.preventDefault();
    // "remote" is a kind of work, not a place on the map.
    const q = form.q.trim(), place = form.location.trim(), remote = /^remote$/i.test(place);
    if (!q && !place) { toast.error("Write some words or a place, or every new job would fit"); return; }
    try { await create({ name: form.name.trim(), filters: { ...(q ? { q } : {}), ...(remote ? { locationType: "remote" } : place ? { location: place } : {}) }, alertsEnabled: true, frequency: form.frequency }).unwrap(); toast.success("Alert saved"); setForm(empty); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The alert was not saved")); }
  };
  return <Panel title="New alert"><form className="flex flex-col gap-4" onSubmit={save}>
    <Field id="alert-name" label="Name"><Input id="alert-name" required maxLength={80} placeholder="Frontend jobs in Dhaka" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
    <Field id="alert-words" label="Words"><Input id="alert-words" maxLength={100} placeholder="React developer" value={form.q} onChange={(event) => setForm({ ...form, q: event.target.value })} /></Field>
    <Field id="alert-place" label="Place"><Input id="alert-place" maxLength={100} placeholder="Dhaka or remote" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
    <Field id="alert-often" label="How often"><NativeSelect id="alert-often" value={form.frequency} onChange={(event) => setForm({ ...form, frequency: event.target.value as SavedSearch["frequency"] })}><option value="daily">Every day</option><option value="weekly">Once a week</option></NativeSelect></Field>
    <Button className="w-full" loading={isLoading}>{!isLoading && <BellPlus />}Save alert</Button>
    <p className="text-note text-ink-soft">Alerts use words, place, category and type of work. They cannot use pay or level yet.</p></form></Panel>;
}
