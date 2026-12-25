"use client";
import Link from "next/link";
import { CalendarDays, CircleCheck, Clock, ExternalLink, UserRound, Video } from "lucide-react";
import { Panel } from "@/src/components/dashboard/parts";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import CalendarButton from "@/src/components/interviews/CalendarButton";
import ChooseTime from "@/src/components/interviews/ChooseTime";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { hasEnded } from "@/src/lib/interviewTimes";
import { useGetMyInterviewsQuery } from "@/src/redux/features/interviews/interviewsApi";

interface Row { _id: string; date: string; start_time: string; end_time: string; timeZone?: string; startAt?: string; endAt?: string; type: string; status: string; meet_link?: string; note?: string;
  job_id?: { _id: string; title: string } | null; interviewer?: { name?: string } | null }
const TIPS = ["Read the job description and the company page again.", "Think of two projects you can explain, with your part in them.", "Check the time zone and open the meeting link a day before.", "Test your microphone, camera and connection.", "Write down a few questions about the team and the work."];

function InterviewCard({ row, past }: { row: Row; past?: boolean }) {
  const start = new Date(row.startAt || row.date), zone = row.startAt ? undefined : "UTC";
  const time = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return (
    <li className="flex flex-wrap items-start gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
      <span className="grid w-16 shrink-0 rounded-xl bg-brand-50 py-2.5 text-center text-brand-800"><span className="text-xs font-medium">{start.toLocaleDateString(undefined, { month: "short", timeZone: zone })}</span><span className="text-2xl leading-tight font-semibold">{start.toLocaleDateString(undefined, { day: "numeric", timeZone: zone })}</span></span>
      <div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">{row.job_id ? <Link href={`/job/${row.job_id._id}`} className="hover:underline">{row.job_id.title}</Link> : "Interview"}</h3>
        {past && <Badge variant={row.status === "completed" ? "success" : "secondary"}>{row.status === "scheduled" ? "Time passed" : row.status === "completed" ? "Done" : "Cancelled"}</Badge>}</div>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft"><Fact icon={Clock}>{row.startAt ? `${time(row.startAt)}${row.endAt ? ` to ${time(row.endAt)}` : ""}, your time` : `${row.start_time} to ${row.end_time} (${row.timeZone || "UTC"})`}</Fact>
          <Fact icon={Video}>{row.type === "in-person" ? "In person" : row.type === "audio" ? "Phone call" : "Video call"}</Fact>{row.interviewer?.name && <Fact icon={UserRound}>With {row.interviewer.name}</Fact>}</ul>
        {row.note && !past && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{row.note}</p>}</div>
      {!past && (row.startAt || row.meet_link) && <div className="flex flex-wrap gap-2.5">{row.startAt && <CalendarButton interviewId={row._id} />}
        {row.meet_link && <Button asChild><a href={row.meet_link} target="_blank" rel="noopener noreferrer"><ExternalLink />Join</a></Button>}</div>}
    </li>
  );
}

export default function JobSeekerInterviewsPage() { return <JobSeekerLayout><Interviews /></JobSeekerLayout>; }
function Interviews() {
  const { data = [], isLoading, isError, refetch } = useGetMyInterviewsQuery({ role: "interviewee" });
  const rows = data as unknown as Row[], when = (row: Row) => Date.parse(row.startAt || row.date);
  const ahead = rows.filter((row) => row.status === "scheduled" && !hasEnded(row)).sort((a, b) => when(a) - when(b));
  const past = rows.filter((row) => !ahead.includes(row)).sort((a, b) => when(b) - when(a));
  return (
    <div className="space-y-6">
      <PageHeader kicker="Your applications" title="Interviews">Pick a time, add it to your calendar and join from here.</PageHeader>
      <ChooseTime />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your interviews" />
          {!isLoading && !isError && <section aria-labelledby="ahead" className="space-y-4"><h2 id="ahead" className="text-lg font-semibold text-ink">Coming up</h2>
            {ahead.length ? <ul className="space-y-4">{ahead.map((row) => <InterviewCard key={row._id} row={row} />)}</ul> : <EmptyState icon={<CalendarDays size={22} aria-hidden="true" />} title="No interviews planned" description="When an employer plans one with you, it appears here." />}</section>}
          {past.length > 0 && <section aria-labelledby="past" className="space-y-4"><h2 id="past" className="text-lg font-semibold text-ink">Earlier</h2><ul className="space-y-4">{past.map((row) => <InterviewCard key={row._id} row={row} past />)}</ul></section>}
        </div>
        <Panel title="Get ready"><ul className="space-y-3 text-sm leading-6 text-ink-soft">{TIPS.map((tip) => <li key={tip} className="flex gap-2.5"><CircleCheck aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand" />{tip}</li>)}</ul></Panel>
      </div>
    </div>
  );
}
