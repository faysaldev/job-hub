"use client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarCheck, CalendarSync, CircleCheck, Clock, UserRound, Video } from "lucide-react";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import CalendarButton from "@/src/components/interviews/CalendarButton";
import ChooseTime from "@/src/components/interviews/ChooseTime";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Rows, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { inWords } from "@/src/lib/applicationStory";
import { beforeDay, clockTime } from "@/src/lib/dates";
import { READY_STEPS, useGetReady } from "@/src/lib/getReady";
import { hasEnded } from "@/src/lib/interviewTimes";
import { useGetMyInterviewsQuery } from "@/src/redux/features/interviews/interviewsApi";
import { useGetInterviewInvitesQuery } from "@/src/redux/features/interviews/invitesApi";

interface Row { _id: string; date: string; start_time: string; end_time: string; timeZone?: string; startAt?: string; endAt?: string; type: string; status: string; meet_link?: string; note?: string;
  job_id?: { _id: string; title: string; company?: { _id: string; companyName?: string } | null } | null; interviewer?: { name?: string } | null }
const PAGE = "/job-seeker/interviews";

function Interview({ row, past, onMove }: { row: Row; past?: boolean; onMove?: () => void }) {
  const start = new Date(row.startAt || row.date), timeZone = row.startAt ? undefined : "UTC", company = row.job_id?.company, minutes = row.startAt && row.endAt ? Math.round((Date.parse(row.endAt) - Date.parse(row.startAt)) / 60_000) : 0;
  const time = row.startAt ? `${clockTime(row.startAt)}${row.endAt ? ` to ${clockTime(row.endAt)}` : ""}, your time` : `${row.start_time} to ${row.end_time} (${row.timeZone || "UTC"})`, name = row.interviewer?.name;
  return <li className="flex flex-wrap items-center gap-4.5">
    <time dateTime={start.toISOString()} className="grid w-16 shrink-0 rounded-xl bg-brand-50 py-2.5 text-center text-brand-700"><span className="text-2xl leading-[1.15] font-bold">{start.toLocaleDateString("en-GB", { day: "2-digit", timeZone })}</span><span className="text-xs font-bold">{start.toLocaleDateString("en-GB", { month: "short", timeZone })}</span></time>
    <div className="min-w-0 flex-[1_1_240px] space-y-1"><h3 className="text-lg leading-snug font-bold tracking-[-.015em] wrap-break-word text-ink">{row.job_id ? <Link href={`/job/${row.job_id._id}`} className="hover:text-brand">{row.job_id.title}{company?.companyName && ` at ${company.companyName}`}</Link> : "Interview"}</h3>
      {past ? <Facts items={[[Clock, minutes ? `${minutes} minutes` : time], [CircleCheck, row.status === "cancelled" ? "It was called off" : name ? `You talked with ${name}` : "Done"]]} />
        : <Facts items={[[Clock, time], [Video, row.type === "in-person" ? "In person" : row.type === "audio" ? "Phone call" : "Video call"], [UserRound, name && `With ${name}`]]} />}
      {row.note && !past && <p className="pt-1 text-field leading-relaxed whitespace-pre-wrap text-ink-soft">{row.note}</p>}</div>
    {past ? row.status !== "cancelled" && company && <Button asChild variant="outline"><Link href={`/job-seeker/reviews?write=${company._id}&kind=interview`}>Share how it went</Link></Button>
      : <div className="flex flex-wrap gap-2">{row.meet_link && <Button asChild><a href={row.meet_link} target="_blank" rel="noopener noreferrer"><Video />Join</a></Button>}{row.startAt && <CalendarButton interviewId={row._id} />}{onMove && <Button variant="outline" onClick={onMove}><CalendarSync />Move it</Button>}</div>}
  </li>;
}

function GetReady({ id, about }: { id?: string; about?: string }) {
  const { done, toggle } = useGetReady(id || "next");
  return <Panel title="Get ready" note={about && `For ${about}`}><ul className="flex flex-col gap-2">{READY_STEPS.map((step, index) => <li key={step}><label className="flex min-h-8 cursor-pointer items-start gap-2.5 py-1 text-field leading-normal font-medium text-ink"><Checkbox className="mt-0.5" checked={done.includes(index)} onCheckedChange={() => toggle(index)} />{step}</label></li>)}</ul></Panel>;
}

export default function JobSeekerInterviewsPage() { return <JobSeekerLayout><Interviews /></JobSeekerLayout>; }
function Interviews() {
  const { data = [], isLoading, isError, refetch } = useGetMyInterviewsQuery({ role: "interviewee" }, { refetchOnMountOrArgChange: true }), { data: invites = [] } = useGetInterviewInvitesQuery(undefined, { refetchOnMountOrArgChange: true });
  const router = useRouter(), choosing = useSearchParams().get("choose"), chosen = invites.find((invite) => invite.application_id === choosing);
  const choose = (application?: string) => router.replace(application ? `${PAGE}?choose=${application}` : PAGE, { scroll: false });
  const rows = data as unknown as Row[], when = (row: Row) => Date.parse(row.startAt || row.date), open = invites.filter((invite) => invite.status === "open");
  const ahead = rows.filter((row) => row.status === "scheduled" && !hasEnded(row)).sort((a, b) => when(a) - when(b));
  const past = rows.filter((row) => !ahead.includes(row)).sort((a, b) => when(b) - when(a));
  /** The employer left other times open, so this one can still be moved. */
  const movable = (row: Row) => invites.find((invite) => invite.interview_id === row._id && invite.status === "booked" && invite.slots.some((slot) => slot.startAt !== invite.bookedFor));
  return <div className="flex flex-col gap-6"><PageHeader title="Interviews">Pick a time, add it to your calendar and join from here.</PageHeader>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      {open.map((invite) => { const company = invite.companyId?.companyName || "An employer", left = invite.slots.length; return <Panel key={invite._id} as="div" className="border-brand-200 bg-brand-50"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Who className="flex-[1_1_260px]" picture={<CompanyLogo name={company} src={invite.companyId?.companyLogo} className="size-12" />} name={<span className="text-base">{left ? `${company} offers ${inWords(left)} ${left === 1 ? "time" : "times"}` : `The times of ${company} have passed`}</span>} note={`${invite.job_id?.title || "Interview"}, ${left ? `choose one ${beforeDay(invite.expiresAt)}` : "ask for new ones"}`} />
        <Button onClick={() => choose(invite.application_id)}>{left ? "Choose a time" : "Ask for new times"}</Button></div></Panel>; })}
      <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your interviews" />
      {!isLoading && !isError && <Panel title="Coming up">{ahead.length ? <Rows className="*:first:pt-1 *:last:pb-0">{ahead.map((row) => { const invite = movable(row); return <Interview key={row._id} row={row} onMove={invite && (() => choose(invite.application_id))} />; })}</Rows>
        : <p className="flex items-center gap-2.5 text-field text-ink-soft"><CalendarCheck aria-hidden="true" className="size-5 shrink-0" />No interviews planned. When an employer plans one with you, it appears here.</p>}</Panel>}
      {past.length > 0 && <Panel title="Done"><Rows className="*:first:pt-1 *:last:pb-0">{past.map((row) => <Interview key={row._id} row={row} past />)}</Rows></Panel>}
    </>} side={<GetReady id={ahead[0]?._id} about={ahead.length > 1 ? ahead[0]?.job_id?.company?.companyName : undefined} />} />
    {chosen && <ChooseTime key={chosen._id} invite={chosen} onClose={() => choose()} />}</div>;
}
