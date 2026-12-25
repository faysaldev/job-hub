"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/src/components/ui/field";
import { TIME_ZONES } from "./InterviewFields";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { countSlots, localZone } from "@/src/lib/interviewTimes";
import { useCreateInterviewInviteMutation } from "@/src/redux/features/interviews/invitesApi";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";

const emptyWindow = { date: "", start_time: "09:00", end_time: "12:00" };
/** Recruiter: give hours that suit you, and the candidate picks one of the times in them. */
export default function OfferTimes({ applicationId }: { applicationId: string }) {
  const { data: team } = useGetTeamQuery();
  const workspace = team?.data.workspace;
  const [windows, setWindows] = useState([emptyWindow]);
  const [form, setForm] = useState({ durationMinutes: 45, timeZone: localZone(), type: "video", meet_link: "", note: "", interviewer: "" });
  const [send, { isLoading }] = useCreateInterviewInviteMutation();
  const change = (index: number, field: keyof typeof emptyWindow, value: string) => setWindows((rows) => rows.map((row, at) => at === index ? { ...row, [field]: value } : row));
  const total = countSlots(windows, form.durationMinutes);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { interviewer, note, ...rest } = form;
    try {
      const { data } = await send({ application_id: applicationId, ...rest, ...(note.trim() ? { note } : {}), ...(interviewer ? { interviewer } : {}), windows: windows.map((row) => ({ ...row, date: `${row.date}T00:00:00.000Z` })) }).unwrap();
      toast.success(`Sent. The candidate can choose from ${data.slots.length} ${data.slots.length === 1 ? "time" : "times"}.`); setWindows([emptyWindow]);
    } catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The times could not be sent")); }
  };
  return <form onSubmit={submit} className="space-y-4">
    <p className="text-sm leading-6 text-ink-soft">Give the hours that suit you. The candidate picks one of the times in them.</p>
    {windows.map((row, index) => <fieldset key={index} className="relative grid grid-cols-2 gap-3 rounded-xl bg-canvas p-4"><legend className="sr-only">Hours {index + 1}</legend>
      <Field id={`hours-${index}-date`} label="Date" className="col-span-2"><Input id={`hours-${index}-date`} type="date" required min={new Date().toISOString().slice(0, 10)} value={row.date} onChange={(event) => change(index, "date", event.target.value)} /></Field>
      <Field id={`hours-${index}-from`} label="From"><Input id={`hours-${index}-from`} type="time" required value={row.start_time} onChange={(event) => change(index, "start_time", event.target.value)} /></Field>
      <Field id={`hours-${index}-to`} label="Until"><Input id={`hours-${index}-to`} type="time" required value={row.end_time} onChange={(event) => change(index, "end_time", event.target.value)} /></Field>
      {windows.length > 1 && <button type="button" className="absolute top-2.5 right-2.5 rounded-full p-1.5 text-ink-soft hover:bg-gray-200 hover:text-ink" aria-label={`Remove hours ${index + 1}`} onClick={() => setWindows((rows) => rows.filter((_row, at) => at !== index))}><X aria-hidden="true" size={16} /></button>}</fieldset>)}
    <Button type="button" variant="outline" size="sm" disabled={windows.length >= 14} onClick={() => setWindows((rows) => [...rows, { ...rows[rows.length - 1], date: "" }])}><Plus />Add more hours</Button>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id="offer-length" label="Interview length"><NativeSelect id="offer-length" value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: Number(event.target.value) })}>{[15, 30, 45, 60, 90, 120].map((value) => <option key={value} value={value}>{value} minutes</option>)}</NativeSelect></Field>
      <Field id="offer-type" label="Kind"><NativeSelect id="offer-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="video">Video call</option><option value="audio">Phone call</option><option value="in-person">In person</option></NativeSelect></Field>
      <Field id="offer-zone" label="Time zone" className={workspace ? "" : "sm:col-span-2"}><Input id="offer-zone" required maxLength={64} list="offer-zones" value={form.timeZone} onChange={(event) => setForm({ ...form, timeZone: event.target.value })} /><datalist id="offer-zones">{TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}</datalist></Field>
      {workspace && <Field id="offer-interviewer" label="Interviewer"><NativeSelect id="offer-interviewer" value={form.interviewer} onChange={(event) => setForm({ ...form, interviewer: event.target.value })}><option value="">Me</option><option value={workspace.company.userId}>Company owner</option>
        {workspace.members.filter((member) => member.status === "active" && member.userId).map((member) => <option key={member._id} value={member.userId}>{member.email} ({member.role})</option>)}</NativeSelect></Field>}</div>
    <Field id="offer-link" label="Meeting link (optional)"><Input id="offer-link" type="url" placeholder="https://" value={form.meet_link} onChange={(event) => setForm({ ...form, meet_link: event.target.value })} /></Field>
    <Field id="offer-note" label="Message to the candidate (optional)"><Textarea id="offer-note" rows={2} maxLength={3000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></Field>
    <p className="text-sm text-ink-soft" aria-live="polite">{total > 40 ? `That makes ${total} times. Offer at most 40.` : `${total} ${total === 1 ? "time" : "times"} to choose from. Times you are already booked for are left out.`}</p>
    <Button loading={isLoading} disabled={!total || total > 40}>Send times</Button></form>;
}
