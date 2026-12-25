"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import Header from "@/src/components/common/Header";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { eventTime, fieldTime } from "@/src/lib/events";
import { useGetManagedEventsQuery, useSaveEventMutation, useSetEventStatusMutation, type ManagedEvent } from "@/src/redux/features/events/eventsApi";
import { confirmAction } from "@/src/lib/confirm";

function Editor({ event, onClose }: { event?: ManagedEvent; onClose: () => void }) {
  const [form, setForm] = useState({ title: event?.title || "", description: event?.description || "", startsAt: fieldTime(event?.startsAt), endsAt: fieldTime(event?.endsAt) });
  const [save, { isLoading }] = useSaveEventMutation();
  const field = (name: keyof typeof form) => ({ className: ui.input, required: true, value: form[name], onChange: (input: { target: { value: string } }) => setForm({ ...form, [name]: input.target.value }) });
  const submit = async (input: FormEvent) => {
    input.preventDefault();
    try { await save({ id: event?._id, body: { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() } }).unwrap(); toast.success(event ? "Event saved" : "Draft saved. Publish it when it is ready."); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The event was not saved")); }
  };
  return <form onSubmit={submit} className={`${ui.card} space-y-4`} aria-label="Event"><h2 className={ui.h2}>{event ? "Edit event" : "New event"}</h2><label className={ui.label}>Title<input minLength={5} maxLength={140} {...field("title")} /></label><label className={ui.label}>Description<textarea rows={5} minLength={20} maxLength={5000} {...field("description")} /></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className={ui.label}>Starts (your time)<input type="datetime-local" {...field("startsAt")} /></label><label className={ui.label}>Ends (your time)<input type="datetime-local" min={form.startsAt} {...field("endsAt")} /></label></div>
    {event?.status === "published" && <p className="text-xs text-slate-600">If you change the start, everyone who joined gets a message.</p>}<div className="flex gap-2"><button className={ui.primary} disabled={isLoading}>{isLoading ? "Saving…" : "Save event"}</button><button type="button" className={ui.secondary} onClick={onClose}>Cancel</button></div></form>;
}
function Manager() {
  const { data, isLoading, isError, refetch } = useGetManagedEventsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [setStatus, { isLoading: saving }] = useSetEventStatusMutation();
  const [editing, setEditing] = useState<string>();
  const change = async (event: ManagedEvent, status: "published" | "cancelled") => {
    if (!await confirmAction(status === "published" ? { title: `Publish "${event.title}"?`, description: "Everyone will be able to see it.", confirmLabel: "Publish" }
      : { title: `Cancel "${event.title}"?`, description: `${event.status === "published" ? "Everyone who joined gets a message. " : ""}This cannot be undone.`, confirmLabel: "Cancel the event", danger: true })) return;
    try { await setStatus({ id: event._id, status }).unwrap(); toast.success(status === "published" ? "Event published" : "Event cancelled"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The event was not changed")); }
  };
  return <>{editing ? <Editor key={editing} event={data?.find((event) => event._id === editing)} onClose={() => setEditing(undefined)} /> : <button type="button" className={ui.primary} onClick={() => setEditing("new")}>Plan an event</button>}
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="events" />{data && !data.length && <Empty>No events yet.</Empty>}
    <ul className="space-y-4">{data?.map((event) => <li key={event._id} className={`${ui.card} flex flex-wrap items-center justify-between gap-3`}><div className="text-sm"><h2 className="font-semibold text-[#163B5C]">{event.title} <span className={`${ui.chip} capitalize`}>{event.status === "published" ? event.phase : event.status}</span></h2><p className="mt-1 text-slate-600">{eventTime(event.startsAt, event.endsAt)} · {event.registrations} joined · {event.booths} {event.booths === 1 ? "booth" : "booths"}</p></div>
      <div className="flex gap-2">{event.status === "published" && <Link href={`/events/${event._id}`} className={ui.secondary}>Open</Link>}{event.status !== "cancelled" && (event.status === "draft" || event.phase === "upcoming") && <button type="button" className={ui.secondary} disabled={!!editing} onClick={() => setEditing(event._id)}>Edit</button>}
        {event.status === "draft" && event.phase === "upcoming" && <button type="button" className={ui.secondary} disabled={saving} onClick={() => void change(event, "published")}>Publish</button>}{event.status !== "cancelled" && event.phase !== "past" && <button type="button" className={ui.secondary} disabled={saving} onClick={() => void change(event, "cancelled")}>Cancel event</button>}</div></li>)}</ul></>;
}
export default function AdminEvents() {
  const { isAdmin, isAuthenticated, sessionChecked } = useAuth();
  return <div className="min-h-screen bg-[#f5f7fb]"><Header /><main id="main-content" className="mx-auto max-w-4xl space-y-6 px-4 py-10">{!sessionChecked ? <p className="text-sm text-slate-600">Loading…</p> : !isAuthenticated || !isAdmin ? <p role="alert">This page is for administrators.</p> : <>
    <Link href="/admin" className="text-sm font-medium text-[#456882] hover:underline">Back to administration</Link><PageHeader kicker="Administration" title="Hiring events">Plan live events. Companies open booths, and job seekers join to chat with them.</PageHeader><Manager /></>}</main></div>;
}
