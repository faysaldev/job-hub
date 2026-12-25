"use client";
import { useRecruiterAnalyticsQuery } from "@/src/redux/features/operations/operationsApi";
import { BriefcaseBusiness, RefreshCw, Users, CalendarCheck2, Megaphone } from "lucide-react";

import { StageBars, TimeBars } from "@/src/components/dashboard/charts";
import { Panel, Quiet } from "@/src/components/dashboard/parts";
import { ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { fillDays } from "@/src/lib/stages";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";

export default function RecruiterAnalyticsWorkspace() {
  const { data, isLoading, isError, refetch, isFetching } = useRecruiterAnalyticsQuery();
  const report = data?.data;
  const metrics = report ? [
    { label: "Open vacancies", value: report.totals.openJobs, icon: BriefcaseBusiness },
    { label: "Applications", value: report.totals.applications, icon: Users },
    { label: "Completed interviews", value: report.totals.completedInterviews, icon: CalendarCheck2 },
    { label: "Active sponsored jobs", value: report.totals.activePromotions, icon: Megaphone },
  ] : [];
  return <RecruiterLayout><div className="space-y-6">
    <PageHeader kicker="Company" title="Hiring analytics" action={<Button variant="outline" onClick={() => refetch()} loading={isFetching && !isLoading}>{!isFetching && <RefreshCw />}Refresh</Button>}>Every applicant and interview of your company.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your analytics" />
    {report && <>
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon }) =>
        <div key={label} className={ui.card}><div className="flex justify-between gap-2 text-sm font-medium text-ink-soft">{label}<Icon aria-hidden="true" className="size-4.5 shrink-0 text-gray-400" /></div><p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p></div>)}</section>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Applicants by stage">{report.funnel.length ? <StageBars rows={report.funnel} /> : <Quiet icon={Users}>No applicants yet. They appear here after you publish a job.</Quiet>}</Panel>
        <Panel title={`Applicants in the last ${report.windowDays} days`}>{report.applicationsPerDay.length ? <TimeBars rows={fillDays(report.applicationsPerDay, report.generatedAt, report.windowDays)} label="New applicants each day" /> : <Quiet icon={Users}>Nobody applied in this time.</Quiet>}</Panel></div>
      <Panel title="Sponsored jobs"><dl className="grid gap-4 sm:grid-cols-3">{[["Running now", report.totals.activePromotions], ["Paid so far", report.totals.paidPromotions], ["All your jobs", report.totals.totalJobs]].map(([label, value]) =>
        <div key={label}><dt className="text-sm text-ink-soft">{label}</dt><dd className="mt-1 text-2xl font-semibold text-ink">{value}</dd></div>)}</dl><p className="mt-5 text-sm text-ink-soft">{report.caveat}</p></Panel>
      <p className="text-sm text-ink-soft">Updated {new Date(report.generatedAt).toLocaleString()}</p>
    </>}
  </div></RecruiterLayout>;
}
