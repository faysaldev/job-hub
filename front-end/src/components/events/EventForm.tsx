"use client";
import { useState, type FormEvent } from "react";
import { BellRing, CalendarCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { dayInput } from "@/src/lib/dates";
import { momentAt, wallTime } from "@/src/lib/events";
import { localZone } from "@/src/lib/interviewTimes";
import { useSaveEventMutation, type ManagedEvent } from "@/src/redux/features/events/eventsApi";

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000;
/** Every zone the browser knows, with the city first: "Dhaka, Asia". */
const zones = (own: string) => [...new Set([own, "UTC", ...Intl.supportedValuesOf("timeZone")])].map((zone) => { const [area, ...city] = zone.split("/"); return { zone, name: city.length ? `${city.reverse().join(", ").replace(/_/g, " ")}, ${area}` : zone }; }).sort((a, b) => a.name.localeCompare(b.name));

export default function EventForm({ event, onClose }: { event?: ManagedEvent; onClose: () => void }) {
  const [zone, setZone] = useState(event?.timeZone || localZone), [all] = useState(() => zones(event?.timeZone || localZone())), start = event && wallTime(event.startsAt, event.timeZone || localZone()), end = event && wallTime(event.endsAt, event.timeZone || localZone());
  const [form, setForm] = useState({ title: event?.title || "", description: event?.description || "", day: start?.day || "", from: start?.time || "14:00", to: end?.time || "17:00", most: event ? String(event.maxBooths || "") : "12" }), [tell, setTell] = useState(event?.tellCompanies ?? true);
  const [save, { isLoading }] = useSaveEventMutation(), nights = Math.max(start && end ? dayNumber(end.day) - dayNumber(start.day) : 0, 0), over = form.to <= form.from ? Math.max(1, nights) : nights > 1 ? nights : 0;
  const field = (name: keyof typeof form) => ({ id: `event-${name}`, value: form[name], onChange: (input: { target: { value: string } }) => setForm({ ...form, [name]: input.target.value }) });
  const submit = async (input: FormEvent) => {
    input.preventDefault();
    const body = { title: form.title.trim(), description: form.description.trim(), startsAt: momentAt(form.day, form.from, zone), endsAt: momentAt(form.day, form.to, zone, over), timeZone: zone, tellCompanies: tell, maxBooths: form.most ? Number(form.most) : null };
    try { await save({ id: event?._id, body }).unwrap(); toast.success(event ? "Event saved" : "Saved as a draft. Publish it when it is ready."); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The event was not saved")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-170 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">{event ? "Edit the event" : "Plan an event"}</DialogTitle>
    <Field id="event-title" label="Name"><Input required minLength={5} maxLength={140} {...field("title")} /></Field>
    <Field id="event-description" label="What is it about?"><Textarea required rows={3} minLength={20} maxLength={5000} {...field("description")} /></Field>
    <div className="grid gap-4 sm:grid-cols-3"><Field id="event-day" label="Day"><Input type="date" required min={event ? undefined : dayInput()} {...field("day")} /></Field><Field id="event-from" label="From"><Input type="time" required {...field("from")} /></Field><Field id="event-to" label="To" hint={over === 1 ? "On the next day" : over ? `${over} days later` : undefined}><Input type="time" required {...field("to")} /></Field></div>
    <div className="grid gap-4 sm:grid-cols-2"><Field id="event-most" label="Booths at most"><Input type="number" inputMode="numeric" min={1} max={200} placeholder="No limit" {...field("most")} /></Field><Field id="event-zone" label="Time zone"><NativeSelect id="event-zone" value={zone} onChange={(input) => setZone(input.target.value)}>{all.map((one) => <option key={one.zone} value={one.zone}>{one.name}</option>)}</NativeSelect></Field></div>
    {event?.status !== "published" && <label className="flex cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><input type="checkbox" checked={tell} onChange={(input) => setTell(input.target.checked)} className="size-5 shrink-0 accent-brand" />Tell companies with open jobs when it is published</label>}
    <Notice icon={BellRing}>{event?.status === "published" ? "If you change the start, everyone who joined gets a message. They also get one an hour before it begins." : "People who join get a message an hour before the start."}</Notice>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading}>{!isLoading && <CalendarCheck />}Save event</Button></DialogBar></form></DialogContent></Dialog>;
}
