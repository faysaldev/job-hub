"use client";
import { useState } from "react";
import Link from "next/link";
import { Ban } from "lucide-react";
import { DecisionDialog, State } from "@/src/components/admin/parts";
import JobDecision from "@/src/components/admin/JobDecision";
import Timeline from "@/src/components/common/Timeline";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Pairs, Panel, Rows } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { ROLES, TARGETS, decisionAbout, decisionName, decisionsFor, stateOf } from "@/src/lib/adminRecords";
import { longDay, pastDay, shortPast } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useAccountFactsQuery, type AccountFacts, type OpsRecord } from "@/src/redux/features/operations/operationsApi";

const people = (count: number) => count === 1 ? "One person" : `${count} people`;
/** What has happened with the account, newest first: reports, decisions, its last job and the day it began. */
const story = (account: AccountFacts) => [
  ...(account.reports.count ? [{ at: account.reports.newest!, title: `Reported by ${people(account.reports.count).toLowerCase()}`, text: account.reports.about ? `About ${TARGETS[account.reports.targetKind || ""]?.replace("post", "").trim() || "something"}: ${account.reports.about}` : undefined }] : []),
  ...account.decisions.map((row) => ({ at: row.createdAt!, title: decisionName(row), text: `${decisionAbout(row)}, by ${row.actor}${row.reason ? `. ${row.reason}` : ""}` })),
  ...(account.lastJobAt ? [{ at: account.lastJobAt, title: account.jobCount === 1 ? "Posted a job" : `Posted ${account.jobCount} jobs`, text: account.openJobs === account.jobCount ? (account.jobCount === 1 ? "It is online" : account.jobCount === 2 ? "Both are online" : "All of them are online") : `${counted(account.openJobs, "job")} online now` }] : []),
  { at: account.createdAt, title: "Signed up", text: account.isEmailVerified ? "Email confirmed" : "Email not confirmed yet" },
].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map(({ at, ...item }) => ({ ...item, when: shortPast(at).replace(/^Today, .*/, "Today") }));

export default function AccountPage({ id }: { id: string }) {
  const { data: account, isError, refetch } = useAccountFactsQuery(id, { refetchOnMountOrArgChange: true }), [deciding, setDeciding] = useState(false), [job, setJob] = useState<string | null>(null);
  if (!account) return isError ? <ErrorState title="Could not open this account" description="It may have been deleted. Go back to the list, or try again." onRetry={() => void refetch()} /> : <DashboardLoading />;
  const row = account as unknown as OpsRecord, options = decisionsFor("users", row), name = account.name || account.email, recruiter = account.role === "recruiter";
  return <div className="flex flex-col gap-6">
    <PageHeader title={name} action={options[0] && <Button variant={options[0].danger ? "danger" : "default"} onClick={() => setDeciding(true)}>{options[0].danger && <Ban />}{options[0].label}</Button>}>{account.email}</PageHeader>
    {account.suspendedAt ? <Notice tone="error">Suspended {pastDay(account.suspendedAt)}{account.suspensionReason ? `: ${account.suspensionReason}` : "."}</Notice>
      : account.reports.count > 0 && <Notice tone="warning">{people(account.reports.count)} reported {account.reports.targetKind === "user" ? "this account" : `${TARGETS[account.reports.targetKind || ""]?.replace(" post", "") || "something"} of this account`} {pastDay(account.reports.newest!)}. Suspending signs the person out{account.openJobs ? ` and takes ${account.openJobs === 1 ? "the open job" : account.openJobs === 2 ? "both open jobs" : `all ${account.openJobs} open jobs`} offline` : ""}.</Notice>}
    <Columns main={<>
      {recruiter && <Panel title="Jobs by this account">{account.jobs.length ? <Rows className="*:first:pt-0 *:last:pb-0">{account.jobs.map((one) => <li key={one._id} className="flex flex-wrap items-center justify-between gap-3"><p className="min-w-0 flex-[1_1_220px] text-field leading-normal font-bold wrap-break-word text-ink">{one.title}</p><span className="flex items-center gap-3"><State kind="jobs" row={one as unknown as OpsRecord} /><Button variant="outline" aria-label={`Open ${one.title}`} onClick={() => setJob(one._id)}>Open</Button></span></li>)}</Rows> : <p className="text-field text-ink-soft">This account has not posted a job.</p>}
        {account.jobCount > account.jobs.length && <p className="text-note text-ink-soft">The newest {account.jobs.length} of {account.jobCount} jobs.</p>}</Panel>}
      <Panel title="What happened"><Timeline items={story(account)} /></Panel></>}
      side={<Panel title="Details"><Pairs items={[["Role", ROLES[account.role]], ["State", stateOf("users", { ...row, reported: account.reports.count > 0 })[0]], ["Joined", longDay(account.createdAt)], ["Email", account.isEmailVerified ? "Confirmed" : "Not confirmed"],
        ["Company", account.company && <Link href={`/company/${account.company._id}`} className="underline-offset-4 hover:underline">{account.company.name}{account.company.verification === "verified" ? "" : ", not checked"}</Link>], ["Plan", account.plan],
        ...(recruiter ? [["Open jobs", String(account.openJobs)], ["Applicants", account.applicants.toLocaleString("en-US")]] as Array<[string, string]> : account.role === "seeker" ? [["Applications", String(account.applications)]] as Array<[string, string]> : []), ["Reports", account.reports.count ? String(account.reports.count) : "None"]]} /></Panel>} />
    {deciding && <DecisionDialog kind="users" id={id} title={`${options[0].danger ? "Suspend" : "Let in"} ${name}`} options={options} done={{ suspend: `${name} is suspended`, restore: `${name} can sign in again` }} onClose={() => setDeciding(false)} />}
    {job && <JobDecision id={job} onClose={() => setJob(null)} />}</div>;
}
