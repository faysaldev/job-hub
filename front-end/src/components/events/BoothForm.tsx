"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useCloseBoothMutation, useSaveBoothMutation, type EventDetails } from "@/src/redux/features/events/eventsApi";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { confirmAction } from "@/src/lib/confirm";
export default function BoothForm({ event }: { event: EventDetails }) {
  const booth = event.myBooth, isOpen = !!booth && !booth.closed;
  const { data } = useGetWorkspaceJobsQuery({ status: "published", limit: 50 });
  const jobs = (data?.data.jobs || []).filter((job) => !job.expired);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ headline: booth?.headline || "", description: booth?.description || "", jobIds: booth?.jobIds || [] as string[] });
  const [save, { isLoading }] = useSaveBoothMutation();
  const [close, { isLoading: closing }] = useCloseBoothMutation();
  const submit = async (input: FormEvent) => {
    input.preventDefault();
    // A job that has closed since would make the server refuse the whole booth.
    try { await save({ id: event._id, body: { ...form, jobIds: data ? form.jobIds.filter((id) => jobs.some((job) => job._id === id)) : form.jobIds } }).unwrap(); toast.success("Your booth is ready"); setEditing(false); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The booth was not saved")); }
  };
  if (!editing) return <div className={`${ui.card} flex flex-wrap items-center justify-between gap-3`}><p className="text-sm text-slate-700">{isOpen ? "Your company has a booth here." : "Meet candidates at this event with a company booth."}</p><div className="flex gap-2"><button type="button" className={isOpen ? ui.secondary : ui.primary} onClick={() => setEditing(true)}>{isOpen ? "Edit booth" : "Open a booth"}</button>
    {isOpen && <button type="button" className={ui.secondary} disabled={closing} onClick={async () => { if (!await confirmAction({ title: "Close your booth?", description: "Visitors will no longer see it or its chat.", confirmLabel: "Close booth", danger: true })) return; try { await close(event._id).unwrap(); toast.success("Booth closed"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The booth was not closed")); } }}>Close booth</button>}</div></div>;
  return <form onSubmit={submit} className={`${ui.card} space-y-4`} aria-label="Company booth"><h2 className={ui.h2}>Your booth</h2><label className={ui.label}>Headline<input required minLength={5} maxLength={140} className={ui.input} placeholder="We are hiring five engineers" value={form.headline} onChange={(input) => setForm({ ...form, headline: input.target.value })} /></label>
    <label className={ui.label}>About your booth (optional)<textarea rows={3} maxLength={2000} className={ui.input} value={form.description} onChange={(input) => setForm({ ...form, description: input.target.value })} /></label>
    {jobs.length > 0 && <fieldset><legend className={ui.label}>Jobs to show (up to 20)</legend><div className="mt-2 max-h-48 space-y-2 overflow-y-auto">{jobs.map((job) => <label key={job._id} className="flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 accent-[#163B5C]" checked={form.jobIds.includes(job._id)} disabled={!form.jobIds.includes(job._id) && form.jobIds.length >= 20}
      onChange={(input) => setForm({ ...form, jobIds: input.target.checked ? [...form.jobIds, job._id] : form.jobIds.filter((id) => id !== job._id) })} />{job.title}</label>)}</div></fieldset>}
    <div className="flex gap-2"><button className={ui.primary} disabled={isLoading}>{isLoading ? "Saving…" : "Save booth"}</button><button type="button" className={ui.secondary} onClick={() => setEditing(false)}>Cancel</button></div></form>;
}
