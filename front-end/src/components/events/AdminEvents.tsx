"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { eventTime, fieldTime } from "@/src/lib/events";
import { useGetManagedEventsQuery, useSaveEventMutation, useSetEventStatusMutation, type ManagedEvent } from "@/src/redux/features/events/eventsApi";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { confirmAction } from "@/src/lib/confirm";

function Editor({ event, onClose }: { event?: ManagedEvent; onClose: () => void }) {
  const [form, setForm] = useState({ title: event?.title || "", description: event?.description || "", startsAt: fieldTime(event?.startsAt), endsAt: fieldTime(event?.endsAt) });
  const [save, { isLoading }] = useSaveEventMutation();
  const field = (name: keyof typeof form) => ({ className: "mt-1.5", required: true, value: form[name], onChange: (input: { target: { value: string } }) => setForm({ ...form, [name]: input.target.value }) });
  const submit = async (input: FormEvent) => {
    input.preventDefault();
    try { await save({ id: event?._id, body: { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() } }).unwrap(); toast.success(event ? "Event saved" : "Draft saved. Publish it when it is ready."); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The event was not saved")); }
  };
  return <form onSubmit={submit} className={`${ui.card} space-y-4`} aria-label="Event"><h2 className={ui.h2}>{event ? "Edit event" : "New event"}</h2><label className={ui.label}>Title<Input minLength={5} maxLength={140} {...field("title")} /></label><label className={ui.label}>Description<Textarea rows={5} minLength={20} maxLength={5000} {...field("description")} /></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className={ui.label}>Starts (your time)<Input type="datetime-local" {...field("startsAt")} /></label><label className={ui.label}>Ends (your time)<Input type="datetime-local" min={form.startsAt} {...field("endsAt")} /></label></div>
    {event?.status === "published" && <p className="text-xs text-ink-soft">If you change the start, everyone who joined gets a message.</p>}<div className="flex gap-2"><Button loading={isLoading}>Save event</Button><Button type="button" variant="outline" onClick={onClose}>Cancel</Button></div></form>;
}
const state = (event: ManagedEvent) => event.status === "published" ? event.phase : event.status;
const LOOK: Record<string, [string, "success" | "brand" | "secondary" | "destructive"]> = { live: ["Live now", "success"], upcoming: ["Coming up", "brand"], past: ["Over", "secondary"], draft: ["Draft", "secondary"], cancelled: ["Cancelled", "destructive"] };
function Manager() {
  const { data, isLoading, isError, refetch } = useGetManagedEventsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [setStatus, { isLoading: saving }] = useSetEventStatusMutation();
  const [editing, setEditing] = useState<string>();
  const change = async (event: ManagedEvent, status: "published" | "cancelled") => {
    if (!await confirmAction(status === "published" ? { title: `Publish "${event.title}"?`, description: "Everyone will be able to see it.", confirmLabel: "Publish" }
      : { title: `Cancel "${event.title}"?`, description: `${event.status === "published" ? "Everyone who joined gets a message. " : ""}This cannot be undone.`, confirmLabel: "Cancel the event", danger: true })) return;
    try { await setStatus({ id: event._id, status }).unwrap(); toast.success(status === "published" ? "Event published" : "Event cancelled"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The event was not changed")); }
  };
  return <>{editing ? <Editor key={editing} event={data?.find((event) => event._id === editing)} onClose={() => setEditing(undefined)} /> : <Button type="button" onClick={() => setEditing("new")}>Plan an event</Button>}
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="events" />{data && !data.length && <Empty>No events yet.</Empty>}
    <ul className="space-y-4">{data?.map((event) => <li key={event._id} className={`${ui.card} flex flex-wrap items-center justify-between gap-3`}><div className="text-sm"><h2 className="font-semibold text-ink"><span className="mr-2">{event.title}</span><Badge variant={LOOK[state(event)]?.[1] || "secondary"}>{LOOK[state(event)]?.[0] || state(event)}</Badge></h2><p className="mt-1 text-ink-soft">{eventTime(event.startsAt, event.endsAt)} · {event.registrations} joined · {event.booths} {event.booths === 1 ? "booth" : "booths"}</p></div>
      <div className="flex gap-2">{event.status === "published" && <Link href={`/events/${event._id}`} className={buttonVariants({ variant: "outline" })}>Open</Link>}{event.status !== "cancelled" && (event.status === "draft" || event.phase === "upcoming") && <Button type="button" variant="outline" disabled={!!editing} onClick={() => setEditing(event._id)}>Edit</Button>}
        {event.status === "draft" && event.phase === "upcoming" && <Button type="button" variant="outline" disabled={saving} onClick={() => void change(event, "published")}>Publish</Button>}{event.status !== "cancelled" && event.phase !== "past" && <Button type="button" variant="outline" disabled={saving} onClick={() => void change(event, "cancelled")}>Cancel event</Button>}</div></li>)}</ul></>;
}
export default function AdminEvents() {
  return <div className="max-w-4xl space-y-6"><PageHeader kicker="Administration" title="Hiring events">Plan live events. Companies open booths, and job seekers join to chat with them.</PageHeader><Manager /></div>;
}
