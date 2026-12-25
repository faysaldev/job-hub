"use client";

import Link from "next/link";
import { Building2, Hourglass, MessageSquare, PartyPopper, Plus, Star, Video, type LucideIcon } from "lucide-react";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import Avatar from "@/src/components/common/Avatar";
import StageCounts from "@/src/components/common/StageCounts";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel, Rows, Who, textLink } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { useAuth } from "@/src/hooks/useAuth";
import { clockTime, fullDay, greeting, pastDay } from "@/src/lib/dates";
import { closingText, daysLeft } from "@/src/lib/jobPresentation";
import { counted } from "@/src/lib/stages";
import { safeLink, talkText } from "@/src/lib/talks";
import { useGetRecruiterDashboardStatsQuery, type RecruiterDashboardStats } from "@/src/redux/features/generals/generalsApi";

type Data = RecruiterDashboardStats;
const seeAll = (href: string, count?: number) => <Link href={href} className={`text-sm ${textLink}`}>See all{count ? ` ${count}` : ""}</Link>;
const quiet = "text-field text-ink-soft";

function OpenJobs({ jobs, total }: { jobs: Data["jobs"]; total: number }) {
  return <Panel title="Your open jobs" action={jobs.length ? seeAll("/recruiter/jobs?status=published", total) : undefined}>{jobs.length ? <Rows>{jobs.map((job) =>
    <li key={job._id} className="flex flex-wrap items-center gap-x-6 gap-y-3"><div className="min-w-0 flex-[1_1_200px]"><Link href={`/recruiter/applicants?job=${job._id}`} className="text-base leading-snug font-bold wrap-break-word text-ink hover:text-brand">{job.title}</Link><p className="text-note text-ink-soft">{closingText(daysLeft(job.applicationDeadline))}</p></div>
      <div className="min-w-0 flex-[1.8_1_280px]"><StageCounts stages={job.stages} /></div></li>)}</Rows>
    : <p className={quiet}>No job is online. <Link href="/recruiter/create-job" className={textLink}>Post a job</Link></p>}</Panel>;
}

function NewApplicants({ rows }: { rows: Data["applicants"]["newest"] }) {
  return <Panel title="New applicants" action={rows.length ? seeAll("/recruiter/applicants") : undefined}>{rows.length ? <Rows className="*:py-3.5">{rows.map((row) => { const name = row.applicant?.name || "Closed account"; return (
    <li key={row._id} className="flex flex-wrap items-center gap-x-2.5 gap-y-3"><Who className="flex-[1_1_220px]" picture={<Avatar name={name} src={row.applicant?.image} className="size-10.5" />} name={name} note={`${row.job_id?.title || "Removed job"}, ${pastDay(row.createdAt).replace(/^on /, "")}`} />
      <div className="flex items-center gap-2.5">{row.match && <Badge variant="brand">{row.match.score}% fit</Badge>}<Button asChild variant="outline"><Link href={`/recruiter/applicants/${row._id}`} aria-label={`Read the application of ${name}`}>Read</Link></Button></div></li>); })}</Rows>
    : <p className={quiet}>New applicants appear here.</p>}</Panel>;
}

function Next({ rows }: { rows: Data["interviews"]["next"] }) {
  const today = new Date().toDateString();
  return <Panel title="Today and next">{rows.length ? <Rows className="*:py-3.5">{rows.map((row) => {
    const start = new Date(row.startAt || row.date), hour = row.startAt ? clockTime(row.startAt) : row.start_time, name = row.interviewee?.name || "Candidate", link = safeLink(row.meet_link), now = start.toDateString() === today;
    return <li key={row._id} className="flex flex-wrap items-center gap-x-3 gap-y-3"><time dateTime={start.toISOString()} className="min-w-13.5 shrink-0 whitespace-nowrap text-lg leading-tight font-bold text-brand-700">{now ? hour : start.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: row.startAt ? undefined : "UTC" })}</time>
      <div className="min-w-0 flex-[1_1_100px]"><p className="text-field leading-snug font-bold wrap-break-word text-ink">{name}</p><p className="text-note text-ink-soft">{now ? talkText(row) : `${hour}, ${talkText(row).toLowerCase()}`}</p></div>
      {link ? <Button asChild variant={now ? "default" : "outline"}><a href={link} target="_blank" rel="noopener noreferrer"><Video />Join<span className="sr-only"> the talk with {name}</span></a></Button>
        : <Button asChild variant="outline"><Link href={row.application_id ? `/recruiter/applicants/${row.application_id}` : "/recruiter/interview-schedule"} aria-label={`Open the talk with ${name}`}>Open</Link></Button>}</li>; })}</Rows>
    : <p className={quiet}>No talks are planned.</p>}</Panel>;
}

function Waiting({ data }: { data: Data }) {
  const rows: Array<{ key: string; icon: LucideIcon; title: string; note: string; act: string; href: string }> = [
    ...(data.waiting.offersAccepted ? [{ key: "accepted", icon: PartyPopper, title: `${counted(data.waiting.offersAccepted, "offer")} accepted`, note: "Mark the person as hired", act: "Open", href: "/recruiter/applicants?stage=offer" }] : []),
    ...data.toRate.map((row) => ({ key: row._id, icon: Star, title: `Rate your talk with ${row.interviewee?.name || "a candidate"}`, note: `Held ${pastDay(row.endAt)}`, act: "Rate", href: `/recruiter/interview-schedule?rate=${row._id}` })),
    ...data.unread.map((row) => ({ key: row._id, icon: MessageSquare, title: `Answer ${row.name || "a candidate"}`, note: `Since ${pastDay(row.at).replace(/^on /, "")}`, act: "Answer", href: `/recruiter/messages?conversation=${row._id}` })),
    ...data.closing.slice(0, 2).map((job) => ({ key: job._id, icon: Hourglass, title: `${job.title} closes soon`, note: closingText(daysLeft(job.applicationDeadline)), act: "Extend", href: `/recruiter/jobs/${job._id}/edit?step=check` }))];
  return <Panel title="Waiting for you">{rows.length ? <Rows className="*:py-3.5">{rows.map(({ key, icon: Icon, title, note, act, href }) =>
    <li key={key} className="flex flex-wrap items-center gap-x-3.5 gap-y-3"><Icon aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><div className="min-w-0 flex-[1_1_130px]"><p className="text-field leading-snug font-bold wrap-break-word text-ink">{title}</p><p className="text-note text-ink-soft">{note}</p></div>
      <Button asChild variant="outline"><Link href={href} aria-label={`${act}: ${title}`}>{act}</Link></Button></li>)}</Rows> : <p className={quiet}>Nothing is waiting for you.</p>}</Panel>;
}

function Overview({ data }: { data: Data }) {
  const { applicants, interviews, quota } = data, interviewer = data.teamRole === "interviewer";
  if (interviewer) return <div className="jh-rise grid items-start gap-6 lg:grid-cols-2"><Next rows={interviews.next} /><Waiting data={data} /></div>;
  return <div className="jh-rise flex flex-col gap-6">
    {quota.overLimit > 0 && <Notice tone="warning">Your plan allows {counted(quota.limit, "open job")} and you have {quota.used}. Your jobs stay online, but you can only add one after closing others or <Link href="/recruiter/billing" className="font-bold underline">changing your plan</Link>.</Notice>}
    <Columns main={<><OpenJobs jobs={data.jobs} total={data.openJobs} /><NewApplicants rows={applicants.newest} /></>} side={<><Next rows={interviews.next} /><Waiting data={data} />
      {quota.limit > 0 && <Panel title="Your plan" action={<Link href="/recruiter/billing" className={`text-sm ${textLink}`}>{data.planName}</Link>}>
        <div className="flex justify-between gap-4"><span className="text-note text-ink-soft">Open jobs</span><span className="text-field leading-tight font-bold text-ink">{quota.used} of {quota.limit}</span></div>
        <progress value={Math.min(quota.used, quota.limit)} max={quota.limit} aria-label="Open jobs used from your plan" className="jh-progress" /></Panel>}</>} /></div>;
}

function Dashboard() {
  const { user } = useAuth(), now = new Date();
  const { data, isError, error, refetch } = useGetRecruiterDashboardStatsQuery(undefined, { refetchOnMountOrArgChange: true });
  const noCompany = isError && (error as { status?: number }).status === 403;
  return <div className="flex flex-col gap-6">
    <PageHeader title={`${greeting(now)}, ${user?.name?.split(" ")[0] || "there"}`} action={data && data.teamRole !== "interviewer" ? <Button asChild><Link href="/recruiter/create-job"><Plus />Post a job</Link></Button> : undefined}>{fullDay(now).replace(" ", ", ")}</PageHeader>
    {noCompany ? <EmptyState icon={<Building2 size={22} aria-hidden="true" />} title="Set up your company first" description="Add your company, or accept a team invitation. Then you can post jobs and see applicants here." actionLabel="Add your company" actionHref="/recruiter/company" />
      : data ? <Overview data={data} /> : isError ? <ErrorState title="Your overview could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}
  </div>;
}

export default function RecruiterDashboard() { return <RecruiterLayout><Dashboard /></RecruiterLayout>; }
