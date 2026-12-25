"use client";
import { useState } from "react";
import Link from "next/link";
import { Clock, EyeOff, Plus, Radio, Store } from "lucide-react";
import { toast } from "sonner";
import EventForm from "@/src/components/events/EventForm";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Facts, Panel, Rows } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { clockTime, comingDay, longDay } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useGetManagedEventsQuery, useSetEventStatusMutation, type ManagedEvent } from "@/src/redux/features/events/eventsApi";

type Change = "published" | "cancelled" | "ended";
const ASK: Record<Change, (event: ManagedEvent) => Parameters<typeof confirmAction>[0]> = {
  published: (event) => ({ title: `Publish "${event.title}"?`, description: `Everyone will be able to see it.${event.tellCompanies ? " Companies with open jobs get a notice." : ""}`, confirmLabel: "Publish" }),
  cancelled: (event) => ({ title: `Cancel "${event.title}"?`, description: `${event.status === "published" ? "Everyone who joined gets a message. " : ""}This cannot be undone.`, confirmLabel: "Cancel the event", danger: true }),
  ended: (event) => ({ title: `End "${event.title}" now?`, description: "All chats close at once, and nobody can write any more. This cannot be undone.", confirmLabel: "End it now", danger: true }),
};
const SAID: Record<Change, string> = { published: "Event published", cancelled: "Event cancelled", ended: "The event is over" };
const until = (event: ManagedEvent) => { const day = comingDay(event.endsAt).toLowerCase(); return `Until ${clockTime(event.endsAt)}${day === "today" ? " today" : `, ${comingDay(event.endsAt)}`}`; };
const taken = ({ booths, maxBooths }: ManagedEvent) => maxBooths ? booths ? `${booths} of ${maxBooths} booths taken` : `No booths yet, room for ${maxBooths}` : booths ? `${counted(booths, "booth")} taken` : "No booths yet";

export default function AdminEvents() {
  const { data, isLoading, isError, refetch } = useGetManagedEventsQuery(undefined, { refetchOnMountOrArgChange: true }), [setStatus, { isLoading: saving }] = useSetEventStatusMutation(), [editing, setEditing] = useState<ManagedEvent | "new" | null>(null);
  const change = async (event: ManagedEvent, status: Change) => {
    if (!await confirmAction(ASK[status](event))) return;
    try { await setStatus({ id: event._id, status }).unwrap(); toast.success(SAID[status]); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The event was not changed")); }
  };
  const events = data || [], live = events.filter((event) => event.status === "published" && event.phase === "live"), coming = events.filter((event) => event.status !== "cancelled" && event.phase !== "past" && !live.includes(event)).sort((a, b) => a.startsAt < b.startsAt ? -1 : 1), over = events.filter((event) => !live.includes(event) && !coming.includes(event)).slice(0, 10);
  return <div className="flex flex-col gap-6"><PageHeader title="Hiring events" action={<Button onClick={() => setEditing("new")}><Plus />Plan an event</Button>}>Plan live events. Companies open booths, and job seekers come to talk.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="events" />
    {live.map((event) => <section key={event._id} aria-label={event.title} className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-ink p-6"><div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2"><Badge variant="success"><Radio />Live now</Badge><h2 className="text-part leading-[1.3] font-bold tracking-[-.015em] wrap-break-word text-white">{event.title}</h2><p className="text-field text-gray-300">{until(event)}. {counted(event.booths, "booth")}, {event.registrations === 1 ? "one person" : `${event.registrations} people`} joined.</p></div>
      <div className="flex flex-wrap gap-2"><Button asChild variant="outline" className="border-white"><Link href={`/events/${event._id}`}>Go in</Link></Button><Button variant="outline" className="border-white/45 bg-transparent text-white hover:border-white hover:bg-white/10" disabled={saving} onClick={() => void change(event, "ended")}>End early</Button></div></section>)}
    {data && <Panel title="Coming up">{coming.length ? <Rows className="*:first:pt-0 *:last:pb-0">{coming.map((event) => { const at = new Date(event.startsAt); return <li key={event._id} className="flex flex-wrap items-center gap-x-4 gap-y-3"><div className="grid size-13.5 shrink-0 content-center rounded-xl bg-brand-50 text-center text-brand-700"><span className="text-xl leading-tight font-bold">{at.getDate()}</span><span className="text-xs font-bold">{at.toLocaleDateString("en-GB", { month: "short" })}</span></div>
      <div className="min-w-0 flex-[1_1_220px]"><p className="flex flex-wrap items-center gap-2 text-field leading-normal font-bold text-ink"><span className="wrap-break-word">{event.title}</span>{event.status === "draft" && <Badge variant="secondary">Draft</Badge>}</p><Facts items={[[Clock, `${clockTime(event.startsAt)} to ${clockTime(event.endsAt)}`], event.status === "draft" ? [EyeOff, "Nobody sees it yet"] : [Store, taken(event)]]} /></div>
      <div className="flex flex-wrap gap-2">{event.status === "draft" && <Button variant="outline" disabled={saving} onClick={() => void change(event, "published")}>Publish</Button>}<Button variant="outline" aria-label={`Edit ${event.title}`} onClick={() => setEditing(event)}>Edit</Button><Button variant="danger" disabled={saving} aria-label={`Cancel ${event.title}`} onClick={() => void change(event, "cancelled")}>Cancel event</Button></div></li>; })}</Rows> : <p className="text-field text-ink-soft">Nothing is planned yet.</p>}</Panel>}
    {over.length > 0 && <Panel title="Over"><Rows className="*:first:pt-0 *:last:pb-0">{over.map((event) => <li key={event._id} className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-field leading-normal font-bold wrap-break-word text-ink">{event.title}</p><p className="text-note text-ink-soft">{longDay(event.startsAt)}, {counted(event.booths, "booth")}, {event.registrations} joined</p></div><Badge variant="secondary">{event.status === "cancelled" ? "Cancelled" : event.status === "draft" ? "Never published" : "Over"}</Badge></li>)}</Rows></Panel>}
    {editing && <EventForm event={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}</div>;
}
