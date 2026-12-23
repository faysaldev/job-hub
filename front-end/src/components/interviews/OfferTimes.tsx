"use client";
import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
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
  return <form onSubmit={submit} className="space-y-3">
    {windows.map((row, index) => <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3"><label className="min-w-36 flex-1 text-xs">Date<input type="date" required className={ui.input} min={new Date().toISOString().slice(0, 10)} value={row.date} onChange={(event) => change(index, "date", event.target.value)} /></label>
      <label className="text-xs">From<input type="time" required className={ui.input} value={row.start_time} onChange={(event) => change(index, "start_time", event.target.value)} /></label>
      <label className="text-xs">To<input type="time" required className={ui.input} value={row.end_time} onChange={(event) => change(index, "end_time", event.target.value)} /></label>
      {windows.length > 1 && <button type="button" className="rounded p-2 text-slate-500 hover:text-slate-800" aria-label={`Remove hours ${index + 1}`} onClick={() => setWindows((rows) => rows.filter((_row, at) => at !== index))}><X size={16} /></button>}</div>)}
    <button type="button" className={ui.secondary} disabled={windows.length >= 14} onClick={() => setWindows((rows) => [...rows, { ...rows[rows.length - 1], date: "" }])}><Plus size={16} />Add more hours</button>
    <div className="grid grid-cols-2 gap-2"><label className="text-xs">Interview length<select className={ui.input} value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: Number(event.target.value) })}>{[15, 30, 45, 60, 90, 120].map((value) => <option key={value} value={value}>{value} minutes</option>)}</select></label>
      <label className="text-xs">Type<select className={ui.input} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="video">Video</option><option value="audio">Audio</option><option value="in-person">In person</option></select></label></div>
    <label className="block text-xs">Time zone<input className={ui.input} required maxLength={64} list="jobhub-time-zones" value={form.timeZone} onChange={(event) => setForm({ ...form, timeZone: event.target.value })} /></label>
    {workspace && <label className="block text-xs">Interviewer<select className={ui.input} value={form.interviewer} onChange={(event) => setForm({ ...form, interviewer: event.target.value })}><option value="">Me</option><option value={workspace.company.userId}>Company owner</option>
      {workspace.members.filter((member) => member.status === "active" && member.userId).map((member) => <option key={member._id} value={member.userId}>{member.email} ({member.role})</option>)}</select></label>}
    <label className="block text-xs">Meeting link (optional)<input className={ui.input} type="url" placeholder="https://" value={form.meet_link} onChange={(event) => setForm({ ...form, meet_link: event.target.value })} /></label>
    <label className="block text-xs">Message to the candidate (optional)<textarea className={ui.input} rows={2} maxLength={3000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
    <p className="text-xs text-slate-600" aria-live="polite">{total > 40 ? `That makes ${total} times. Offer at most 40.` : `${total} ${total === 1 ? "time" : "times"} to choose from. Times you are already booked for are left out.`}</p>
    <button className={ui.primary} disabled={isLoading || !total || total > 40}>{isLoading ? "Sending…" : "Send times to candidate"}</button></form>;
}
