"use client";

import Link from "next/link";
import { BriefcaseBusiness, Building2, CalendarClock, CalendarDays, CircleDollarSign, ClipboardCheck, FileText, HandCoins, PartyPopper, MessageSquare, Plus, Users } from "lucide-react";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import Avatar from "@/src/components/common/Avatar";
import { StageBars, TimeBars } from "@/src/components/dashboard/charts";
import { DashboardLoading, InterviewRow, Panel, Quiet, StatTile, TodoList, type Todo } from "@/src/components/dashboard/parts";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { useAuth } from "@/src/hooks/useAuth";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import { counted, stageOf } from "@/src/lib/stages";
import { useGetRecruiterDashboardStatsQuery, type RecruiterDashboardStats } from "@/src/redux/features/generals/generalsApi";

function todos({ waiting }: RecruiterDashboardStats): Todo[] {
  return [
    waiting.offersAccepted > 0 && { href: "/recruiter/applicants?stage=offer", icon: PartyPopper, title: `${counted(waiting.offersAccepted, "offer")} accepted`, text: "Mark the person as hired to finish" },
    waiting.newApplicants > 0 && { href: "/recruiter/applicants?stage=applied", icon: Users, title: `Review ${counted(waiting.newApplicants, "new applicant")}`, text: "Nobody has moved them to a stage yet" },
    waiting.toFinish > 0 && { href: "/recruiter/interview-schedule", icon: ClipboardCheck, title: `Close ${counted(waiting.toFinish, "past interview")}`, text: "Mark as done and leave a score" },
    waiting.messages > 0 && { href: "/recruiter/messages", icon: MessageSquare, title: `Read ${counted(waiting.messages, "new message")}`, text: "From candidates" },
    waiting.offersOut > 0 && { href: "/recruiter/applicants?stage=offer", icon: HandCoins, PartyPopper, title: `${counted(waiting.offersOut, "offer")} without an answer`, text: "Waiting for the candidate" },
    waiting.drafts > 0 && { href: "/recruiter/jobs", icon: FileText, title: `Finish ${counted(waiting.drafts, "job draft")}`, text: "Not visible to candidates yet" },
  ].filter((item) => !!item);
}
const deadline = (value: string) => { const days = Math.ceil((Date.parse(value) - Date.now()) / 86400_000); return days <= 1 ? "Closes within a day" : `Closes in ${days} days`; };
const change = ({ recent, previous }: RecruiterDashboardStats["applicants"]) => !recent && !previous ? "None in the last 30 days" : `${recent} in the last 30 days, ${previous} before that`;

function Overview({ data }: { data: RecruiterDashboardStats }) {
  const { applicants, interviews, quota, closing } = data, interviewer = data.teamRole === "interviewer";
  return (
    <div className="jh-rise space-y-6">
      {quota.overLimit > 0 && <Notice tone="warning">Your plan allows {counted(quota.limit, "open job")} and you have {quota.used}. Your jobs stay online, but you can only add one after closing others or <Link href="/recruiter/billing" className="font-semibold underline">changing your plan</Link>.</Notice>}
      {!interviewer && <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile href="/recruiter/jobs" icon={BriefcaseBusiness} label="Open jobs" value={data.openJobs} note={quota.limit ? `${quota.used} of ${quota.limit} places used` : "See your listings"} />
        <StatTile href="/recruiter/applicants" icon={Users} label="Applicants" value={applicants.total} note={change(applicants)} />
        <StatTile href="/recruiter/interview-schedule" icon={CalendarDays} label="Interviews ahead" value={interviews.total} note={interviews.total ? "On the calendar" : "Nothing planned"} />
        <StatTile href="/recruiter/jobs" icon={CircleDollarSign} label="Average pay offered" value={data.avgSalary ? formatJobSalary(data.avgSalary, data.avgSalary, undefined, true, data.avgSalaryCurrency).split(" – ")[0] : "None yet"} note={data.avgSalary ? "Per year, open jobs" : "Add pay to your jobs"} />
      </div>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          <Panel title="Waiting for you"><TodoList items={todos(data)} done="You are up to date." /></Panel>
          {!interviewer && <Panel title="New applicants" link={applicants.newest.length ? { href: "/recruiter/applicants", label: "See all" } : undefined}>
            {!applicants.newest.length ? <Quiet icon={Users}>Nobody has applied yet. {data.openJobs ? "New applicants appear here." : <Link href="/recruiter/create-job" className="font-medium text-ink underline">Post a job</Link>}</Quiet> :
              <ul>{applicants.newest.map((row) => { const stage = stageOf(row.status), name = row.applicant?.name || "Deleted account"; return (
                <li key={row._id} className="flex items-center gap-3.5 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0"><Avatar name={name} src={row.applicant?.image} className="size-11" />
                  <span className="min-w-0 flex-1">{row.applicant ? <Link href={`/candidates/${row.applicant._id}`} className="block truncate font-medium text-ink hover:underline">{name}</Link> : <span className="block text-ink-soft">{name}</span>}
                    <span className="block truncate text-sm text-ink-soft">{row.job_id?.title || "Removed job"} · {new Date(row.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></span>
                  <Badge variant={stage.badge}>{stage.label}</Badge></li>); })}</ul>}
          </Panel>}
          {!interviewer && applicants.total > 0 && <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Applicants by stage" link={{ href: "/recruiter/analytics", label: "Analytics" }}><StageBars rows={applicants.stages} /></Panel>
            <Panel title="Last 30 days"><TimeBars rows={applicants.perDay} label="New applicants each day" /></Panel></div>}
        </div>
        <div className="grid min-w-0 gap-6">
          <Panel title={interviewer ? "Your next interviews" : "Next interviews"} link={interviews.total ? { href: "/recruiter/interview-schedule", label: "See all" } : undefined}>
            {!interviews.next.length ? <Quiet icon={CalendarDays}>No interviews planned.</Quiet> :
              <ul>{interviews.next.map((row) => <InterviewRow key={row._id} interview={row} title={row.interviewee?.name || "Candidate"} text={row.job_id?.title} />)}</ul>}
          </Panel>
          {!interviewer && <Panel title="Closing soon" link={closing.length ? { href: "/recruiter/jobs", label: "Manage jobs" } : undefined}>
            {!closing.length ? <Quiet icon={CalendarClock}>No job closes in the next 7 days.</Quiet> :
              <ul>{closing.map((job) => <li key={job._id} className="flex items-center justify-between gap-4 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0"><span className="min-w-0"><Link href={`/job/${job._id}`} className="block truncate font-medium text-ink hover:underline">{job.title}</Link>
                <span className="block text-sm text-ink-soft">{deadline(job.applicationDeadline)}</span></span><span className="shrink-0 text-sm text-ink-soft">{counted(job.applicants, "applicant")}</span></li>)}</ul>}
          </Panel>}
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { data, isError, error, refetch } = useGetRecruiterDashboardStatsQuery(undefined, { refetchOnMountOrArgChange: true });
  const noCompany = isError && (error as { status?: number }).status === 403;
  return (
    <div className="space-y-8">
      <PageHeader kicker="Overview" title={`Hello, ${user?.name?.split(" ")[0] || "there"}`} action={data && data.teamRole !== "interviewer" ? <Button asChild><Link href="/recruiter/create-job"><Plus />Post a job</Link></Button> : undefined}>Your hiring today.</PageHeader>
      {noCompany ? <EmptyState icon={<Building2 size={22} aria-hidden="true" />} title="Set up your company first" description="Add your company, or accept a team invitation. Then you can post jobs and see applicants here." actionLabel="Add your company" actionHref="/recruiter/company" />
        : data ? <Overview data={data} /> : isError ? <ErrorState title="Your overview could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}
    </div>
  );
}

export default function RecruiterDashboard() { return <RecruiterLayout><Dashboard /></RecruiterLayout>; }
