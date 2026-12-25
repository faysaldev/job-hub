"use client";
import { useState, type FormEvent } from "react";
import { Clock, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { DialogBar, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { dayInput } from "@/src/lib/dates";
import { localZone } from "@/src/lib/interviewTimes";
import { ROUND_WORDS } from "@/src/lib/talks";
import { useUpdateATSMutation } from "@/src/redux/features/applications/applicationsApi";
import { useGetTeamQuery, type ApplicantPage } from "@/src/redux/features/hiring/hiringApi";
import { useScheduleInterviewMutation } from "@/src/redux/features/interviews/interviewsApi";
import { useCreateInterviewInviteMutation } from "@/src/redux/features/interviews/invitesApi";

const MOST = 14;
/** The end of a talk on the same day, or nothing when it would run past midnight. */
const endOf = (start: string, minutes: number) => { const end = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + minutes; return end < 1440 ? `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}` : ""; };

/** Several times to choose from, or one that is fixed. */
export default function PlanInterview({ person, onClose }: { person: ApplicantPage; onClose: () => void }) {
  const { user } = useAuth(), { data: team } = useGetTeamQuery(), workspace = team?.data.workspace, name = person.applicant?.name || "this person", first = name.split(" ")[0];
  const [several, setSeveral] = useState(true), [times, setTimes] = useState([{ date: "", hour: "10:00" }]);
  const [form, setForm] = useState({ round: "first", minutes: "45", type: "video", meet_link: "", interviewer: "", note: "" });
  const [act, { isLoading: moving }] = useUpdateATSMutation(), [invite, { isLoading: sending }] = useCreateInterviewInviteMutation(), [plan, { isLoading: planning }] = useScheduleInterviewMutation();
  const field = (name: keyof typeof form) => ({ id: `plan-${name}`, value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });
  const change = (index: number, next: Partial<(typeof times)[number]>) => setTimes(times.map((row, at) => at === index ? { ...row, ...next } : row));
  const rows = several ? times : times.slice(0, 1), zone = localZone(), busy = moving || sending || planning;
  const colleagues = [...(workspace?.owner?.name && workspace.company.userId !== user?._id ? [[workspace.company.userId, workspace.owner.name]] : []),
    ...(workspace?.members || []).filter((member) => member.status === "active" && member.userId && member.userId !== user?._id).map((member) => [member.userId!, member.name || member.email])];
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const minutes = Number(form.minutes), days = rows.map(({ date, hour }) => ({ date: `${date}T00:00:00.000Z`, start_time: hour, end_time: endOf(hour, minutes) }));
    if (days.some((day) => !day.end_time)) { toast.error("A talk has to end on the same day. Choose an earlier hour."); return; }
    const more = { timeZone: zone, type: form.type as "video", round: form.round, ...(form.type === "video" && form.meet_link ? { meet_link: form.meet_link } : {}), ...(form.note.trim() ? { note: form.note.trim() } : {}), ...(form.interviewer ? { interviewer: form.interviewer } : {}) };
    try {
      if (person.status === "applied") await act({ applicationId: person._id, body: { action: "stage", status: "under_review" } }).unwrap();
      if (several) await invite({ application_id: person._id, durationMinutes: minutes, windows: days, ...more }).unwrap();
      else await plan({ application_id: person._id, job_id: person.job_id._id, interviewee: person.applicant._id, ...days[0], ...more }).unwrap();
      toast.success(several ? `Sent. ${first} can choose now.` : `Planned. We told ${first}.`); onClose();
    } catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The interview was not planned")); }
  };
  return <form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">Plan an interview with {name}</DialogTitle>
    <Tabs value={several ? "several" : "one"} onValueChange={(value) => setSeveral(value === "several")}><TabsList aria-label="Who chooses the time"><TabsTrigger type="button" value="several">Offer several times</TabsTrigger><TabsTrigger type="button" value="one">Set one time</TabsTrigger></TabsList></Tabs>
    <div className="grid gap-4 sm:grid-cols-3"><Field id="plan-round" label="Kind of talk"><NativeSelect {...field("round")}>{Object.entries(ROUND_WORDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
      <Field id="plan-minutes" label="How long"><NativeSelect {...field("minutes")}>{[15, 30, 45, 60, 90, 120].map((value) => <option key={value} value={value}>{value} minutes</option>)}</NativeSelect></Field>
      <Field id="plan-type" label="Where"><NativeSelect {...field("type")}><option value="video">Video call</option><option value="audio">Phone call</option><option value="in-person">In person</option></NativeSelect></Field></div>
    <fieldset className="flex min-w-0 flex-col gap-2.5"><legend className="pb-2.5 text-sm font-bold text-ink">{several ? "Times to choose from" : "The time"}</legend>
      {rows.map((row, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2.5"><Input type="date" required aria-label={`Day ${index + 1}`} min={dayInput()} value={row.date} onChange={(event) => change(index, { date: event.target.value })} />
        <Input type="time" required aria-label={`Hour ${index + 1}`} value={row.hour} onChange={(event) => change(index, { hour: event.target.value })} />
        {several && <Button type="button" variant="outline" size="icon" aria-label={`Remove time ${index + 1}`} disabled={times.length === 1} onClick={() => setTimes(times.filter((_row, at) => at !== index))}><Trash2 /></Button>}</div>)}
      {several && times.length < MOST && <Button type="button" variant="outline" className="self-start" onClick={() => setTimes([...times, { ...times[times.length - 1] }])}><Plus />Add a time</Button>}</fieldset>
    <Field id="plan-interviewer" label="Who joins"><NativeSelect {...field("interviewer")}><option value="">{user?.name ? `${user.name}, you` : "You"}</option>{colleagues.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
    {form.type === "video" && <Field id="plan-meet_link" label="Link to the call" hint="You can also leave this empty and send it later."><Input type="url" pattern="https://.*" title="Starts with https://" maxLength={2048} placeholder="https://" {...field("meet_link")} /></Field>}
    <Field id="plan-note" label="Message"><Textarea rows={3} maxLength={3000} placeholder={several ? "Please choose the time that suits you." : undefined} {...field("note")} /></Field>
    <Notice icon={Clock}>These hours are in your time zone, {zone.replace(/_/g, " ")}. {first} sees them in their own.</Notice>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy}>{!busy && <Send />}{several ? `Send ${times.length} ${times.length === 1 ? "time" : "times"}` : "Plan the interview"}</Button></DialogBar></form>;
}
