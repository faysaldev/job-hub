"use client";
import { useState } from "react";
import Link from "next/link";
import { DayArea } from "@/src/components/dashboard/charts";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Bars, Columns, Pairs, Panel, Strip, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { waitingTime } from "@/src/lib/companyInsights";
import { fillDays } from "@/src/lib/stages";
import { useRecruiterAnalyticsQuery } from "@/src/redux/features/operations/operationsApi";

export default function RecruiterAnalyticsWorkspace() {
  const [days, setDays] = useState<30 | 90>(30), { data, isLoading, isError, isFetching, refetch } = useRecruiterAnalyticsQuery(days, { refetchOnMountOrArgChange: true }), report = data?.data;
  return <RecruiterLayout><div className="flex flex-col gap-6">
    <PageHeader title="Analytics" action={<NativeSelect aria-label="Time" className="w-auto" value={days} onChange={(event) => setDays(event.target.value === "90" ? 90 : 30)}><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></NativeSelect>}>Every applicant and interview of your company.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your numbers" />
    {report && <div aria-busy={isFetching} className={`flex flex-col gap-6 ${isFetching ? "opacity-60" : ""}`}><Strip items={[["People who applied", String(report.progress.applied)], ["Usual time to answer", report.usualReply ? waitingTime(report.usualReply.medianHours).replace("about ", "") : "Not known yet"], ["Reached an interview", String(report.progress.interview)], ["Hired", String(report.progress.hired)]]} />
      <Columns main={<><Panel title="People who applied" note={`Each point is one day, last ${report.windowDays} days`}><DayArea rows={fillDays(report.applicationsPerDay, report.generatedAt, report.windowDays)} label={`People who applied on each of the last ${report.windowDays} days`} /></Panel>
        {report.jobs.length > 0 ? <Table label="Numbers for each job" className="min-w-140"><thead><tr><TableHead className="w-[38%]">Job</TableHead>{["Views", "Applied", "Interview", "Offer"].map((name) => <TableHead key={name} className="text-right">{name}</TableHead>)}</tr></thead><tbody>{report.jobs.map((job) => <TableRow key={job._id}><TableCell className="font-medium"><Link href={`/recruiter/applicants?job=${job._id}`} className="hover:text-brand">{job.title || "Removed job"}</Link></TableCell>{[job.views, job.applied, job.interview, job.offer].map((value, index) => <TableCell key={index} className="text-right tabular-nums">{value.toLocaleString("en-US")}</TableCell>)}</TableRow>)}</tbody></Table>
          : <Panel as="div"><p className="text-field text-ink-soft">Nobody applied in this time. <Link href="/recruiter/jobs" className={textLink}>See your job listings</Link></p></Panel>}</>}
        side={<><Panel title="How far people get"><Bars max={Math.max(1, report.progress.applied)} items={[["Applied", report.progress.applied], ["Read", report.progress.read], ["Interview", report.progress.interview], ["Offer", report.progress.offer], ["Hired", report.progress.hired]].map(([name, value]) => ({ name: String(name), value: Number(value) }))} /></Panel>
          <Panel title="Promoted jobs"><Pairs items={[["Running now", String(report.totals.activePromotions)], ["Paid so far", `$${(report.totals.paidPromotionCents / 100).toLocaleString("en-US")}`], ["Free weeks left", String(report.totals.creditBalance)]]} /><p className="text-note text-ink-soft">These figures do not tell how many people came because of a promotion.</p></Panel></>} /></div>}
  </div></RecruiterLayout>;
}
