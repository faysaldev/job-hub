"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus, CalendarSync, CalendarX, CircleCheck, MoreVertical, Star, UserRound, Users, Video } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import ApplicantWindow, { type ApplicantStep } from "@/src/components/hiring/ApplicantWindow";
import InterviewScorecard, { ADVICE, type Scorecard } from "@/src/components/hiring/InterviewScorecard";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel, Rows, Who, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { clockTime, dayInput, dayMonth, fullDay, pastDay, untilDay } from "@/src/lib/dates";
import { saveFile } from "@/src/lib/download";
import { hasEnded } from "@/src/lib/interviewTimes";
import { counted } from "@/src/lib/stages";
import { ROUND_WORDS, safeLink } from "@/src/lib/talks";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";
import { useGetMyInterviewsQuery, useRescheduleInterviewMutation, useUpdateInterviewStatusMutation } from "@/src/redux/features/interviews/interviewsApi";
import { useCancelInterviewInviteMutation, useGetInterviewCalendarMutation, useGetInterviewInvitesQuery, type InterviewInvite } from "@/src/redux/features/interviews/invitesApi";

interface Row { _id: string; date: string; start_time: string; end_time: string; timeZone?: string; startAt?: string; endAt?: string; type: string; round?: string; status: string; meet_link?: string; note?: string;
  application_id?: { _id: string } | string | null; job_id?: { title?: string } | null; interviewee?: { name?: string; image?: string } | null; interviewer?: string | { _id: string } | null; scorecard?: Scorecard }
const PAGE = "/recruiter/interview-schedule", WAYS: Record<string, string> = { video: "by video", audio: "by phone", "in-person": "in person" };
const when = (row: Row) => Date.parse(row.startAt || row.date), who = (row: Row) => row.interviewee?.name || "Candidate", appOf = (row: Row) => (typeof row.application_id === "object" ? row.application_id?._id : row.application_id) || "";
const interviewerOf = (row: Row) => (typeof row.interviewer === "object" ? row.interviewer?._id : row.interviewer) || "", start = (row: Row) => row.startAt || row.date;
const about = (row: Row) => `${ROUND_WORDS[row.round as "first"] || "Interview"} ${WAYS[row.type] || ""}${row.startAt && row.endAt ? `, ${Math.round((Date.parse(row.endAt) - Date.parse(row.startAt)) / 60_000)} minutes` : ""}`;
/** The interviewers one can choose: the owner and everyone active in the team, by name. */
function useColleagues() {
  const { data } = useGetTeamQuery(), team = data?.data.workspace;
  return team ? [{ id: team.company.userId, name: team.owner?.name || "Company owner" }, ...team.members.filter((member) => member.status === "active" && member.userId).map((member) => ({ id: member.userId!, name: member.name || member.email }))] : [];
}

function More({ row, onMove }: { row: Row; onMove: () => void }) {
  const [update, { isLoading }] = useUpdateInterviewStatusMutation(), [calendar] = useGetInterviewCalendarMutation(), open = row.status === "scheduled", ended = hasEnded(row);
  const setStatus = async (status: "completed" | "cancelled") => {
    if (status === "cancelled" && !await confirmAction({ title: `Call off the talk with ${who(row)}?`, description: "We tell them at once.", confirmLabel: "Call it off", danger: true })) return;
    try { await update({ interviewId: row._id, status }).unwrap(); toast.success(status === "completed" ? "Marked as done" : `Called off. We told ${who(row).split(" ")[0]}.`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The interview was not changed")); }
  };
  const save = async () => { try { saveFile(await calendar(row._id).unwrap(), "interview.ics", "text/calendar"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The calendar file could not be made")); } };
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label={`More for ${who(row)}`} disabled={isLoading}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    {appOf(row) && <DropdownMenuItem asChild><Link href={`/recruiter/applicants/${appOf(row)}`}><UserRound />Open application</Link></DropdownMenuItem>}
    {open && !ended && row.startAt && <DropdownMenuItem onSelect={() => void save()}><CalendarPlus />Add to calendar</DropdownMenuItem>}{open && <DropdownMenuItem onSelect={onMove}><CalendarSync />Change the time</DropdownMenuItem>}
    {open && <DropdownMenuItem onSelect={() => void setStatus("completed")}><CircleCheck />Mark as done</DropdownMenuItem>}{open && !ended && <DropdownMenuItem variant="destructive" onSelect={() => void setStatus("cancelled")}><CalendarX />Call it off</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>;
}
function Slot({ row, today, by, onMove }: { row: Row; today?: boolean; by?: string; onMove: () => void }) {
  const link = safeLink(row.meet_link), day = new Date(start(row)), time = row.startAt ? clockTime(row.startAt) : row.start_time, near = when(row) - Date.now() < 7 * 86_400_000;
  return <li className="flex flex-wrap items-center gap-x-4 gap-y-3"><time dateTime={day.toISOString()} className={`shrink-0 text-prose font-bold text-brand-700 ${today ? "w-13" : "w-24"}`}>{today ? time : `${near ? day.toLocaleDateString("en-GB", { weekday: "short" }) : day.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${time}`}</time>
    <div className="min-w-0 flex-[1_1_220px]"><p className="text-field font-bold text-ink"><Link href={`/recruiter/applicants/${appOf(row)}`} className="hover:text-brand">{who(row)}</Link></p><p className="text-note text-ink-soft">{about(row)}. {row.job_id?.title}{by && `. With ${by}`}{!row.startAt && ` (${row.timeZone || "UTC"})`}</p></div>
    <div className="flex gap-2">{today && (link ? <Button asChild><a href={link} target="_blank" rel="noopener noreferrer"><Video />Join</a></Button> : <Button asChild variant="outline"><Link href={`/recruiter/applicants/${appOf(row)}`}>Open</Link></Button>)}<More row={row} onMove={onMove} /></div></li>;
}
function Move({ row, onClose }: { row: Row; onClose: () => void }) {
  const colleagues = useColleagues(), [move, { isLoading }] = useRescheduleInterviewMutation();
  const [plan, setPlan] = useState({ date: new Date(row.date).toISOString().slice(0, 10), start_time: row.start_time, end_time: row.end_time, timeZone: row.timeZone || "UTC", meet_link: row.meet_link || "", interviewer: interviewerOf(row) });
  const field = (name: keyof typeof plan) => ({ id: `move-${name}`, value: plan[name], onChange: (event: { target: { value: string } }) => setPlan({ ...plan, [name]: event.target.value }) });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (plan.end_time <= plan.start_time) { toast.error("The end must be after the start"); return; }
    const { interviewer, ...rest } = plan;
    try { await move({ interviewId: row._id, ...rest, ...(interviewer ? { interviewer } : {}) }).unwrap(); toast.success(`New time saved. We told ${who(row).split(" ")[0]}.`); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The new time was not saved")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="content-start sm:max-w-155 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">Change the time with {who(row)}</DialogTitle><DialogDescription className="text-ink-soft">{about(row)}. {row.job_id?.title}</DialogDescription>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Field id="move-date" label="Day" className="max-sm:col-span-2"><Input type="date" required min={dayInput()} {...field("date")} /></Field><Field id="move-start_time" label="From"><Input type="time" required {...field("start_time")} /></Field><Field id="move-end_time" label="Until"><Input type="time" required {...field("end_time")} /></Field></div>
    <div className="grid gap-4 sm:grid-cols-2"><Field id="move-timeZone" label="Time zone"><Input required maxLength={64} {...field("timeZone")} /></Field><Field id="move-interviewer" label="Who joins"><NativeSelect {...field("interviewer")}>{!colleagues.some((person) => person.id === plan.interviewer) && <option value={plan.interviewer}>As before</option>}{colleagues.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</NativeSelect></Field></div>
    {row.type === "video" && <Field id="move-meet_link" label="Link to the call"><Input type="url" placeholder="https://" {...field("meet_link")} /></Field>}
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Keep the old time</Button><Button loading={isLoading}>Save new time</Button></DialogBar></form></DialogContent></Dialog>;
}
const Face = ({ row }: { row: Row }) => <Avatar name={who(row)} src={row.interviewee?.image} className="size-10.5" />;
function Waiting({ invite, onPlan }: { invite: InterviewInvite; onPlan: () => void }) {
  const [cancel, { isLoading }] = useCancelInterviewInviteMutation(), person = typeof invite.interviewee === "object" ? invite.interviewee : null, name = person?.name || "Candidate";
  const takeBack = async () => {
    if (!await confirmAction({ title: "Take these times back?", description: `${name} can no longer choose one of them.`, confirmLabel: "Take them back", danger: true })) return;
    try { await cancel(invite._id).unwrap(); toast.success("Times taken back"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The times were not taken back")); }
  };
  return <li className="flex flex-col gap-3.5"><Who picture={<Avatar name={name} src={person?.image} className="size-10.5" />} name={<Link href={`/recruiter/applicants/${invite.application_id}`} className="hover:text-brand">{name}</Link>} note={invite.slots.length ? `${counted(invite.slots.length, "time")} sent, ${untilDay(invite.expiresAt)}` : "No time is free any more"} />
    <Button variant="outline" className="w-full" onClick={onPlan}>Change the times</Button><button type="button" disabled={isLoading} onClick={() => void takeBack()} className={`cursor-pointer self-center text-sm ${textLink}`}>Take the times back</button></li>;
}

export default function InterviewSchedulePage() { return <RecruiterLayout><Interviews /></RecruiterLayout>; }
function Interviews() {
  const { user } = useAuth(), router = useRouter(), asked = useSearchParams().get("rate"), { data = [], isLoading, isError, refetch } = useGetMyInterviewsQuery({ role: "interviewer" }, { refetchOnMountOrArgChange: true }), { data: invites = [] } = useGetInterviewInvitesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [tab, setTab] = useState("ahead"), [moving, setMoving] = useState<Row | null>(null), [step, setStep] = useState<{ step: ApplicantStep; id: string } | null>(null), colleagues = useColleagues();
  const rate = (id?: string) => router.replace(id ? `${PAGE}?rate=${id}` : PAGE, { scroll: false });
  const rows = data as unknown as Row[], waiting = invites.filter((invite) => invite.status === "open"), mine = (row: Row) => interviewerOf(row) === user?._id;
  const ahead = rows.filter((row) => row.status === "scheduled" && !hasEnded(row)).sort((a, b) => when(a) - when(b)), over = rows.filter((row) => !ahead.includes(row)).sort((a, b) => when(b) - when(a));
  const toRate = over.filter((row) => mine(row) && row.status !== "cancelled" && !row.scorecard?.overall), done = over.filter((row) => !toRate.includes(row)), rating = rows.find((row) => row._id === asked && mine(row));
  const today = ahead.filter((row) => new Date(start(row)).toDateString() === new Date().toDateString()), rest = ahead.filter((row) => !today.includes(row)), near = rest.filter((row) => when(row) - Date.now() < 7 * 86_400_000), later = rest.filter((row) => !near.includes(row));
  const nameOf = (row: Row) => mine(row) ? undefined : colleagues.find((person) => person.id === interviewerOf(row))?.name;
  const slots = (list: Row[], now?: boolean) => <Rows className="*:py-3.5">{list.map((row) => <Slot key={row._id} row={row} today={now} by={nameOf(row)} onMove={() => setMoving(row)} />)}</Rows>;
  const waitList = <Rows className="*:first:pt-0 *:last:pb-0">{waiting.map((invite) => <Waiting key={invite._id} invite={invite} onPlan={() => setStep({ step: "plan", id: invite.application_id })} />)}</Rows>;
  const rateList = <Rows className="*:first:pt-0 *:last:pb-0">{toRate.map((row) => <li key={row._id} className="flex flex-col gap-3.5"><div className="flex items-center gap-2"><Who className="flex-1" picture={<Face row={row} />} name={who(row)} note={`Held ${pastDay(start(row))}`} />{row.status === "scheduled" && <More row={row} onMove={() => setMoving(row)} />}</div><Button className="w-full" onClick={() => rate(row._id)}><Star />Rate the talk</Button></li>)}</Rows>;
  const quiet = (text: string) => <p className="text-field text-ink-soft">{text}</p>, ready = !isLoading && !isError;
  return <div className="flex flex-col gap-6">
    <PageHeader title="Interviews" action={<Button asChild variant="outline"><Link href="/recruiter/applicants"><Users />See applicants</Link></Button>}>New ones are planned from an applicant.</PageHeader>
    <Tabs value={tab} onValueChange={setTab} className="gap-6"><TabsList aria-label="Which interviews">{([["ahead", "Coming up", ahead.length], ["waiting", "Waiting for a time", waiting.length], ["rate", "To rate", toRate.length], ["done", "Done", done.length]] as const).map(([value, label, count]) => <TabsTrigger key={value} value={value}>{label}{ready ? ` ${count}` : ""}</TabsTrigger>)}</TabsList>
      <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your interviews" />
      {ready && <><TabsContent value="ahead"><Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<><Panel title={`Today, ${fullDay(new Date())}`}>{today.length ? slots(today, true) : quiet("Nothing planned for today.")}</Panel>
        {near.length > 0 && <Panel title="Next days">{slots(near)}</Panel>}{later.length > 0 && <Panel title="Later">{slots(later)}</Panel>}</>}
        side={waiting.length || toRate.length ? <>{waiting.length > 0 && <Panel title="Waiting for a time">{waitList}</Panel>}{toRate.length > 0 && <Panel title="To rate">{rateList}</Panel>}</> : <Panel title="Nothing waits for you">{quiet("Times you sent and talks to rate show up here.")}</Panel>} /></TabsContent>
        <TabsContent value="waiting"><Panel as="div" className="max-w-130">{waiting.length ? waitList : quiet("Nobody has to choose a time right now.")}</Panel></TabsContent>
        <TabsContent value="rate"><Panel as="div" className="max-w-130">{toRate.length ? rateList : quiet("You have rated every talk you held.")}</Panel></TabsContent>
        <TabsContent value="done"><Panel as="div">{done.length ? <Rows className="*:py-3.5">{done.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3"><Who className="flex-[1_1_260px]" picture={<Face row={row} />} name={<Link href={`/recruiter/applicants/${appOf(row)}`} className="hover:text-brand">{who(row)}</Link>} note={`${about(row)}, ${dayMonth(start(row))}. ${row.job_id?.title || ""}${nameOf(row) ? `. With ${nameOf(row)}` : ""}`} />
          <div className="flex items-center gap-2">{row.status === "cancelled" ? <Badge variant="secondary">Called off</Badge> : row.scorecard?.overall ? <Badge variant="success">{row.scorecard.overall} of 5, {ADVICE[row.scorecard.recommendation]?.toLowerCase()}</Badge> : <Badge variant="warning">Not rated yet</Badge>}{mine(row) && row.status !== "cancelled" && <Button variant="outline" onClick={() => rate(row._id)}>Change rating</Button>}</div></li>)}</Rows> : quiet("Finished talks are kept here.")}</Panel></TabsContent></>}</Tabs>
    {moving && <Move row={moving} onClose={() => setMoving(null)} />}{step && <ApplicantWindow step={step.step} id={step.id} onClose={() => setStep(null)} />}
    {rating && <InterviewScorecard key={rating._id} interviewId={rating._id} name={who(rating)} about={`${rating.job_id?.title || "Interview"}, held ${pastDay(start(rating))}`} saved={rating.scorecard?.overall ? rating.scorecard : undefined} onOffer={appOf(rating) ? () => setStep({ step: "offer", id: appOf(rating) }) : undefined} onClose={() => rate()} />}
  </div>;
}
