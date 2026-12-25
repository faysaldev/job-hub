"use client";

import Link from "next/link";
import { BadgeCheck, BriefcaseBusiness, CalendarCheck2, CalendarClock, CalendarDays, FileText, HandCoins, MailOpen, MessageSquare, PartyPopper, Search, Target, UserRound } from "lucide-react";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { StageBars, TimeBars } from "@/src/components/dashboard/charts";
import { DashboardLoading, InterviewRow, Panel, Quiet, StatTile, TodoList, type Todo } from "@/src/components/dashboard/parts";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { formatJobSalary, hasValidSalary } from "@/src/lib/jobPresentation";
import { counted, stageOf } from "@/src/lib/stages";
import { useGetSeekerDashboardStatsQuery, type ProfileGap, type SeekerDashboardStats } from "@/src/redux/features/generals/generalsApi";
import { useGetRecommendedJobsQuery } from "@/src/redux/features/matching/matchingApi";

const GAPS: Record<ProfileGap, string> = { headline: "Add a headline", skills: "Add your skills", experience: "Add your work experience", resume: "Upload a resume", about: "Write a few lines about yourself",
  projects: "Show a project", education: "Add your education", photo: "Add a photo", location: "Add your location" };

function todos({ waiting }: SeekerDashboardStats): Todo[] {
  return [
    waiting.jobOffers > 0 && { href: "/job-seeker/applications", icon: PartyPopper, title: `Answer ${counted(waiting.jobOffers, "job offer")}`, text: "Accept or decline before it runs out" },
    waiting.interviewTimes > 0 && { href: "/job-seeker/interviews", icon: CalendarClock, title: `Choose a time for ${counted(waiting.interviewTimes, "interview")}`, text: "The employer is waiting for your pick" },
    waiting.tests > 0 && { href: "/job-seeker/tests", icon: BadgeCheck, title: `Take ${counted(waiting.tests, "skill test")}`, text: "An employer asked you to do this" },
    waiting.talkOffers > 0 && { href: "/job-seeker/offers", icon: HandCoins, title: `Answer ${counted(waiting.talkOffers, "offer to talk", "offers to talk")}`, text: "Companies that found your profile" },
    waiting.messages > 0 && { href: "/job-seeker/messages", icon: MessageSquare, title: `Read ${counted(waiting.messages, "new message")}`, text: "From employers" },
  ].filter((item) => !!item);
}

function Overview({ data }: { data: SeekerDashboardStats }) {
  const { applications, interviews, profileStrength, profileGaps, recent } = data;
  const { data: matches } = useGetRecommendedJobsQuery({ page: 1, limit: 3 }, { refetchOnMountOrArgChange: true });
  return (
    <div className="jh-rise space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile href="/job-seeker/applications" icon={BriefcaseBusiness} label="Applications" value={applications.total} note={applications.thisWeek ? `${applications.thisWeek} in the last 7 days` : "None in the last 7 days"} />
        <StatTile href="/job-seeker/interviews" icon={CalendarDays} label="Interviews ahead" value={interviews.total} note={interviews.total ? "On your calendar" : "Nothing planned"} />
        <StatTile href="/job-seeker/applications" icon={CalendarCheck2} label="Hired" value={applications.hired} note={applications.hired ? "Well done" : "Your next step"} />
        <StatTile href="/job-seeker/profile" icon={UserRound} label="Profile" value={`${profileStrength}%`} note={profileGaps.length ? `${counted(profileGaps.length, "part")} to add` : "Complete"} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          <Panel title="Waiting for you"><TodoList items={todos(data)} done="Nothing is waiting for your answer." /></Panel>
          <Panel title="Your latest applications" link={{ href: "/job-seeker/applications", label: "See all" }}>
            {!recent.length ? <Quiet icon={Search}>You have not applied yet. <Link href="/job" className="font-medium text-ink underline">Find a job</Link></Quiet> :
              <ul>{recent.map((row) => { const stage = stageOf(row.status), company = row.job_id?.company?.companyName || "Company"; return (
                <li key={row._id} className="flex items-center gap-3.5 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0"><CompanyLogo name={company} src={row.job_id?.company?.companyLogo} />
                  <span className="min-w-0 flex-1">{row.job_id ? <Link href={`/job/${row.job_id._id}`} className="block truncate font-medium text-ink hover:underline">{row.job_id.title}</Link> : <span className="block text-ink-soft">This job was removed</span>}
                    <span className="flex items-center gap-1.5 truncate text-sm text-ink-soft">{company}{row.viewedAt && row.status === "applied" && <><span aria-hidden="true">·</span><MailOpen aria-hidden="true" className="size-3.5 shrink-0" />Seen by the employer</>}</span></span>
                  <Badge variant={stage.badge}>{stage.label}</Badge></li>); })}</ul>}
          </Panel>
          {applications.total > 0 && <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Where they stand"><StageBars rows={applications.stages} /></Panel>
            <Panel title="Sent each week"><TimeBars rows={applications.perWeek} label="Applications sent each week" weekly /></Panel></div>}
        </div>
        <div className="grid min-w-0 gap-6">
          <Panel title="Next interviews" link={interviews.total ? { href: "/job-seeker/interviews", label: "See all" } : undefined}>
            {!interviews.next.length ? <Quiet icon={CalendarDays}>No interviews planned. They appear here as soon as one is set.</Quiet> :
              <ul>{interviews.next.map((row) => <InterviewRow key={row._id} interview={row} title={row.job_id?.title || "Interview"} text={row.job_id?.company?.companyName} />)}</ul>}
          </Panel>
          <Panel title="Your profile" link={{ href: "/job-seeker/profile", label: "Edit" }}>
            <div className="flex items-center justify-between text-sm"><span className="text-ink-soft">Complete</span><span className="font-semibold text-ink tabular-nums">{profileStrength}%</span></div>
            <progress value={profileStrength} max={100} aria-label="Profile completed" className="jh-progress mt-2" />
            {profileGaps.length ? <ul className="mt-4 space-y-2.5 text-sm">{profileGaps.slice(0, 4).map((gap) => <li key={gap}><Link href="/job-seeker/profile" className="flex items-center gap-2.5 text-ink hover:underline"><span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-line-strong" />{GAPS[gap]}</Link></li>)}</ul>
              : <p className="mt-4 text-sm text-ink-soft">Everything is filled in.</p>}
          </Panel>
          <Panel title="Jobs for you" link={matches?.jobs.length ? { href: "/job-seeker/recommended", label: "See all" } : undefined}>
            {matches?.jobs.length ? <ul className="-mx-2 space-y-1">{matches.jobs.map((job) => <li key={job._id}><Link href={`/job/${job._id}`} className="flex items-center gap-3.5 rounded-xl px-2 py-2.5 hover:bg-gray-50">
              <CompanyLogo name={job.company?.companyName || job.title} src={job.company?.companyLogo} /><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{job.title}</span>
                <span className="block truncate text-sm text-ink-soft">{hasValidSalary(job.salaryMin, job.salaryMax) ? formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency) : job.company?.companyName}</span></span>
              <Badge variant="brand">{job.match.score}% match</Badge></Link></li>)}</ul>
              : <Quiet icon={Target}>{matches?.needsSkills ? <><Link href="/job-seeker/profile" className="font-medium text-ink underline">Add your skills</Link> to see jobs that fit you.</> : "Jobs that fit your profile appear here."}</Quiet>}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { data, isError, refetch } = useGetSeekerDashboardStatsQuery(undefined, { refetchOnMountOrArgChange: true });
  return (
    <div className="space-y-8">
      <PageHeader kicker="Overview" title={`Hello, ${user?.name?.split(" ")[0] || "there"}`} action={<div className="flex flex-wrap gap-2.5">
        <Button asChild variant="outline"><Link href="/job-seeker/profile"><FileText />{data && !data.resumeLink ? "Add a resume" : "My profile"}</Link></Button><Button asChild><Link href="/job"><Search />Find jobs</Link></Button></div>}>
        Your job search today.</PageHeader>
      {data ? <Overview data={data} /> : isError ? <ErrorState title="Your overview could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}
    </div>
  );
}

// The layout decides who may be here, so nothing is asked from the API before that.
export default function JobSeekerDashboard() { return <JobSeekerLayout><Dashboard /></JobSeekerLayout>; }
