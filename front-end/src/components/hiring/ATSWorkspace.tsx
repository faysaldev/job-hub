"use client";
import { useMemo, useState } from "react";
import { ClipboardList, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "@/src/components/common/Avatar";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import MatchBadge from "@/src/components/matching/MatchBadge";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useAddress } from "@/src/hooks/useAddress";
import { counted, STAGES, stageOf } from "@/src/lib/stages";
import { useMarkApplicationViewedMutation } from "@/src/redux/features/applications/applicationsApi";
import { useGetATSApplicationsQuery, type ATSFilters, type ApplicationStage } from "@/src/redux/features/hiring/hiringApi";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import ApplicantDetails from "./ApplicantDetails";
import BulkActions from "./BulkActions";

const stages: Array<{ value: ApplicationStage | "all"; label: string }> = [{ value: "all", label: "All" }, ...STAGES];
export default function ATSWorkspace() {
  const asked = useAddress().get("stage");
  const [picked, setStage] = useState<ApplicationStage | "all" | null>(null), stage = picked ?? stages.find(({ value }) => value === asked)?.value ?? "all";
  const [selected, setSelected] = useState<string | null>(null), [checked, setChecked] = useState<string[]>([]);
  const [jobId, setJobId] = useState(""), [screening, setScreening] = useState<ATSFilters["screening"]>(), [page, setPage] = useState(1);
  /** A new list: what was open or ticked may not be on it. */
  const resetList = (nextPage = 1) => { setPage(nextPage); setSelected(null); setChecked([]); };
  const { data: jobList } = useGetWorkspaceJobsQuery(), [markViewed] = useMarkApplicationViewedMutation();
  const { data, isLoading, isFetching, isError, refetch } = useGetATSApplicationsQuery({ page, limit: 25, ...(stage === "all" ? {} : { status: stage }), ...(jobId ? { jobId } : {}), ...(screening ? { screening } : {}) });
  const applications = useMemo(() => data?.data || [], [data]), pagination = data?.pagination;
  // Moving the last applications off a page leaves it empty; step back to one that exists.
  if (pagination && !isFetching && page > Math.max(1, pagination.totalPages)) setPage(Math.max(1, pagination.totalPages));
  const ticked = applications.filter((app) => checked.includes(app._id)), current = applications.find((app) => app._id === selected);
  const filtered = stage !== "all" || !!jobId || !!screening;
  return <RecruiterLayout><div className="space-y-6">
    <PageHeader kicker="Hiring" title="Applicants">Read applications, plan interviews and make offers.</PageHeader>
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Stage" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-gray-100 p-1">{stages.map((item) => <button key={item.value} type="button" aria-pressed={stage === item.value} onClick={() => { setStage(item.value); resetList(); }}
        className="h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm font-medium text-ink-soft transition-colors hover:text-ink aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-xs">{item.label}</button>)}</div>
      <NativeSelect aria-label="Filter by job" className="sm:w-56" value={jobId} onChange={(event) => { setJobId(event.target.value); resetList(); }}><option value="">All jobs</option>{(jobList?.data.jobs || []).filter((job) => job.status !== "draft").map((job) => <option key={job._id} value={job._id}>{job.title}</option>)}</NativeSelect>
      <NativeSelect aria-label="Filter by screening result" className="sm:w-56" value={screening || ""} onChange={(event) => { setScreening((event.target.value || undefined) as ATSFilters["screening"]); resetList(); }}><option value="">Any answers</option><option value="passed">No missed must haves</option><option value="flagged">Missed a must have</option></NativeSelect>
    </div>
    <BulkActions selected={ticked.map((app) => ({ id: app._id, name: app.applicant?.name || "Candidate" }))} onDone={setChecked} />
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="applicants" />
    {!isLoading && !isError && (!applications.length ? <EmptyState icon={<ClipboardList size={22} aria-hidden="true" />} title={filtered ? "Nobody matches these filters" : "No applicants yet"} description={filtered ? "Try another stage or job." : "People who apply to your jobs appear here."} {...(filtered ? {} : { actionLabel: "See your jobs", actionHref: "/recruiter/jobs" })} />
      : <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-label="Applicant list" className={cn("overflow-hidden rounded-2xl border border-line bg-white shadow-sm", current && "max-lg:hidden")}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 text-sm text-ink-soft"><label className="flex items-center gap-3"><input type="checkbox" checked={ticked.length === applications.length} onChange={(event) => setChecked(event.target.checked ? applications.map((app) => app._id) : [])} />Select all on this page</label><span>{counted(pagination?.total ?? 0, "application")}</span></div>
          <ul className="divide-y divide-line">{applications.map((app) => { const name = app.applicant?.name || "Candidate", at = stageOf(app.status); return <li key={app._id} className={cn("flex items-start", selected === app._id && "bg-brand-50")}>
            <input type="checkbox" className="mt-7.5 ml-5 shrink-0" aria-label={`Select ${name} for ${app.job_id?.title || "job"}`} checked={checked.includes(app._id)} onChange={(event) => setChecked((ids) => event.target.checked ? [...ids, app._id] : ids.filter((id) => id !== app._id))} />
            <button type="button" aria-pressed={selected === app._id} onClick={() => { setSelected(app._id); if (!app.viewedAt) void markViewed(app._id); }} className="flex w-full min-w-0 cursor-pointer items-start gap-3.5 p-4 text-left hover:bg-gray-50/70 focus-visible:-outline-offset-2">
              <Avatar name={name} src={app.applicant?.image} className="size-11" />
              <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate font-medium text-ink">{name}</span>{!app.viewedAt && <span className="size-2 shrink-0 rounded-full bg-brand"><span className="sr-only">New</span></span>}</span>
                <span className="block truncate text-sm text-ink-soft">{app.job_id?.title || "Job"}, {new Date(app.createdAt).toLocaleDateString()}</span>
                <span className="mt-2 flex flex-wrap gap-1.5"><Badge variant={at.badge}>{at.label}</Badge>{app.match && <MatchBadge match={app.match} />}{app.boostPriority === 1 && <Badge variant="brand">Highlighted</Badge>}{app.screeningFlagged && <Badge variant="warning">Missed a must have</Badge>}{app.referredBy && <Badge variant="outline">Referred</Badge>}</span></span></button></li>; })}</ul>
          {pagination && pagination.totalPages > 1 && <nav aria-label="Application pages" className="flex items-center justify-between border-t border-line p-4 text-sm text-ink-soft"><Button variant="outline" size="sm" disabled={page <= 1 || isFetching} onClick={() => resetList(page - 1)}>Previous</Button>Page {pagination.page} of {pagination.totalPages}<Button variant="outline" size="sm" disabled={page >= pagination.totalPages || isFetching} onClick={() => resetList(page + 1)}>Next</Button></nav>}
        </section>
        <aside aria-label="Application details" className={cn("rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto", !current && "max-lg:hidden")}>
          {current ? <ApplicantDetails key={current._id} application={current} onBack={() => setSelected(null)} /> : <div className="py-16 text-center text-sm text-ink-soft"><UserRound aria-hidden="true" className="mx-auto mb-3 size-6 text-gray-400" />Choose an applicant to read their application.</div>}</aside>
      </div>)}
  </div></RecruiterLayout>;
}
