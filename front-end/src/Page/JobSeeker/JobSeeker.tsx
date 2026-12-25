"use client";

import Link from "next/link";
import { BadgeCheck, CalendarClock, FileCheck, HandCoins, MessageSquare, type LucideIcon } from "lucide-react";
import ApplicationRow from "@/src/components/applications/ApplicationRow";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import JobRow from "@/src/components/jobs/JobRow";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel, Rows, Ticks, Who, textLink } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { clockTime, fullDay, greeting, untilDay } from "@/src/lib/dates";
import { READY_STEPS, useGetReady } from "@/src/lib/getReady";
import { closingText, daysLeft } from "@/src/lib/jobPresentation";
import { counted } from "@/src/lib/stages";
import { useGetSeekerDashboardStatsQuery, type ProfileGap, type SeekerDashboardStats } from "@/src/redux/features/generals/generalsApi";
import { useGetRecommendedJobsQuery } from "@/src/redux/features/matching/matchingApi";

const PARTS: Record<ProfileGap, [done: string, missing: string]> = { headline: ["Headline", "Add a headline"], skills: ["Skills", "Add your skills"], experience: ["Work experience", "Add your work experience"], resume: ["Resume", "Upload a resume"],
  about: ["About you", "Write a few lines about yourself"], projects: ["A project", "Show a project"], education: ["Education", "Add your education"], photo: ["Photo", "Add a photo"], location: ["Place", "Add where you live"] };
const KINDS = { video: "Video call", audio: "Phone call", "in-person": "Meeting" };
const seeAll = (href: string, count?: number) => <Link href={href} className={`text-sm ${textLink}`}>See all{count ? ` ${count}` : ""}</Link>;

/** The one thing that matters most right now, in the dark band. */
function NextStep({ interviews }: { interviews: SeekerDashboardStats["interviews"] }) {
  const next = interviews.next[0], { done } = useGetReady(next?._id);
  const clear = "border-white/45 bg-transparent text-white hover:border-white hover:bg-white/10";
  const text = next ? (() => {
    const start = next.startAt || next.date, company = next.job_id?.company?.companyName || "the employer";
    const minutes = next.startAt && next.endAt ? Math.round((Date.parse(next.endAt) - Date.parse(next.startAt)) / 60_000) : 0;
    return { above: `Next, on ${fullDay(start, next.startAt ? undefined : "UTC")}`, title: `Interview with ${company} at ${next.startAt ? clockTime(start) : next.start_time}`,
      below: `${KINDS[next.type] || "Interview"}${next.interviewer?.name ? ` with ${next.interviewer.name}` : ""}${minutes ? `, ${minutes} minutes` : ""}. You prepared ${done.length} of ${READY_STEPS.length} things.` };
  })() : { above: "Nothing is planned yet", title: "Find your next job", below: "Interviews show up here as soon as one has a time." };
  return <section aria-label="Next step" className="flex flex-wrap items-center gap-x-10 gap-y-6 rounded-[calc(20px*var(--jh-corner))] bg-ink p-[clamp(22px,3vw,34px)] text-white">
    <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3 text-field text-gray-300 max-sm:flex-[1_1_240px]"><p>{text.above}</p><h2 className="text-2xl leading-[1.3] font-bold tracking-[-.015em] text-balance text-white sm:text-3xl sm:leading-[1.3]">{text.title}</h2><p>{text.below}</p></div>
    <div className="flex flex-wrap gap-2.5">{next ? <><Button asChild variant="outline" className="border-white"><Link href="/job-seeker/interviews">Get ready</Link></Button><Button asChild variant="outline" className={clear}><Link href="/job-seeker/messages">Ask for another time</Link></Button></>
      : <><Button asChild variant="outline" className="border-white"><Link href="/job">Browse jobs</Link></Button><Button asChild variant="outline" className={clear}><Link href="/job-seeker/recommended">Jobs for you</Link></Button></>}</div>
  </section>;
}

function Waiting({ data }: { data: SeekerDashboardStats }) {
  const left = (until?: string) => { const days = daysLeft(until); return days === null ? "" : `, ${days < 1 ? "last day" : `${counted(days, "day")} left`}`; };
  const rows: Array<{ key: string; icon: LucideIcon; title: string; note: string; act: string; href: string }> = data.waitingFor.map((row) => ({ key: `${row.kind}${row.id}`, ...(
    row.kind === "job-offer" ? { icon: FileCheck, title: "Read your offer", note: `${row.company}${row.until ? `, ${untilDay(row.until)}` : ""}`, act: "Open", href: `/job-seeker/applications/${row.id}/offer` }
    : row.kind === "interview-time" ? { icon: CalendarClock, title: "Choose an interview time", note: `${row.company}${row.until ? `, ${untilDay(row.until)}` : ""}`, act: "Choose", href: `/job-seeker/interviews?choose=${row.id}` }
    : row.kind === "talk-offer" ? { icon: HandCoins, title: "Answer an offer to talk", note: `${row.company}${left(row.until)}`, act: "Read", href: "/job-seeker/offers" }
    : { icon: BadgeCheck, title: "Take a skill test", note: `${row.company}${row.until ? `, ${untilDay(row.until)}` : ""}`, act: "Open", href: "/job-seeker/tests" }) }));
  if (data.waiting.messages) rows.push({ key: "messages", icon: MessageSquare, title: `Read ${counted(data.waiting.messages, "new message")}`, note: "From employers", act: "Read", href: "/job-seeker/messages" });
  return <Panel title="Waiting for you">{rows.length ? <Rows className="*:py-3.5">{rows.map(({ key, icon: Icon, title, note, act, href }) =>
    <li key={key} className="flex flex-wrap items-center gap-x-3.5 gap-y-3"><Icon aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><div className="min-w-0 flex-[1_1_130px]"><p className="text-field leading-snug font-bold text-ink">{title}</p><p className="text-note text-ink-soft">{note}</p></div>
      <Button asChild variant="outline"><Link href={href} aria-label={`${act}: ${title}, ${note}`}>{act}</Link></Button></li>)}</Rows>
    : <p className="text-field text-ink-soft">Nothing is waiting for your answer.</p>}</Panel>;
}

function Profile({ strength, gaps }: { strength: number; gaps: ProfileGap[] }) {
  const done = (Object.keys(PARTS) as ProfileGap[]).filter((part) => !gaps.includes(part));
  return <Panel title="Your profile" action={<p className="text-field font-bold text-ink tabular-nums">{strength}%</p>}>
    <progress value={strength} max={100} aria-label="Profile completed" className="jh-progress" />
    {!!done.length && <Ticks items={done.slice(0, gaps.length ? 3 : 4).map((part) => PARTS[part][0])} />}
    {!!gaps.length && <ul className="flex flex-col gap-2.5">{gaps.slice(0, 2).map((gap) => <li key={gap} className="flex items-center gap-2.5"><span aria-hidden="true" className="size-4.5 shrink-0 rounded-full border-2 border-line-strong" /><Link href="/job-seeker/profile/edit" className={`text-sm ${textLink}`}>{PARTS[gap][1]}</Link></li>)}</ul>}
  </Panel>;
}

function Overview({ data }: { data: SeekerDashboardStats }) {
  const { data: matches } = useGetRecommendedJobsQuery({ page: 1, limit: 2, sort: "newest" }, { refetchOnMountOrArgChange: true });
  return <div className="jh-rise flex flex-col gap-6"><NextStep interviews={data.interviews} />
    <Columns main={<>
      <Panel title="Your applications" action={data.recent.length ? seeAll("/job-seeker/applications", data.applications.total) : undefined}>
        {data.recent.length ? <Rows className="*:py-5">{data.recent.map((row) => <li key={row._id}><ApplicationRow row={row} /></li>)}</Rows>
          : <p className="text-field text-ink-soft">You have not applied yet. <Link href="/job" className={textLink}>Find a job</Link></p>}</Panel>
      <Panel title="New jobs that fit you" action={matches?.jobs.length ? seeAll("/job-seeker/recommended", matches.pagination.total) : undefined}>
        {matches?.jobs.length ? <Rows>{matches.jobs.map((job) => <li key={job._id}><JobRow job={job} company={job.company?.companyName || "Company"} logo={job.company?.companyLogo} /></li>)}</Rows>
          : <p className="text-field text-ink-soft">{matches?.needsSkills ? <><Link href="/job-seeker/profile/edit" className={textLink}>Add your skills</Link> to see jobs that fit you.</> : "Jobs that fit your profile appear here."}</p>}</Panel>
    </>} side={<>
      <Waiting data={data} /><Profile strength={data.profileStrength} gaps={data.profileGaps} />
      {!!data.closing.length && <Panel title="Saved jobs closing soon"><ul className="flex flex-col gap-4">{data.closing.map((job) => { const company = job.company?.companyName || "Company"; return (
        <li key={job._id} className="flex items-center gap-3"><Who className="flex-1" picture={<CompanyLogo name={company} src={job.company?.companyLogo} className="size-10.5" />} name={job.title} note={closingText(daysLeft(job.applicationDeadline))} />
          <Button asChild variant="outline"><Link href={`/job/${job._id}`} aria-label={`Apply for ${job.title} at ${company}`}>Apply</Link></Button></li>); })}</ul></Panel>}
    </>} />
  </div>;
}

function Dashboard() {
  const { user } = useAuth(), now = new Date();
  const { data, isError, refetch } = useGetSeekerDashboardStatsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <div className="flex flex-col gap-6">
    <PageHeader title={`${greeting(now)}, ${user?.name?.split(" ")[0] || "there"}`}>{fullDay(now).replace(" ", ", ")}</PageHeader>
    {data ? <Overview data={data} /> : isError ? <ErrorState title="Your overview could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}
  </div>;
}

// The layout decides who may be here, so nothing is asked from the API before that.
export default function JobSeekerDashboard() { return <JobSeekerLayout><Dashboard /></JobSeekerLayout>; }
