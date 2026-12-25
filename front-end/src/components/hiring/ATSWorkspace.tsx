"use client";
import { ui } from "@/src/components/layout/workspaceUi";
import { useMemo, useState } from "react";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import { useMarkApplicationViewedMutation, useUpdateATSMutation, type ATSAction } from "@/src/redux/features/applications/applicationsApi";
import { useScheduleInterviewMutation } from "@/src/redux/features/interviews/interviewsApi";
import { answerText } from "@/src/lib/screening";
import MatchBadge, { MatchSkills } from "@/src/components/matching/MatchBadge";
import BulkActions from "./BulkActions";
import SendTest from "@/src/components/skill-tests/SendTest";
import OfferTimes from "@/src/components/interviews/OfferTimes";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetATSApplicationsQuery, useGetTeamQuery, type ATSFilters, type ApplicationStage } from "@/src/redux/features/hiring/hiringApi";
import { confirmAction } from "@/src/lib/confirm";
import { toast } from "sonner";
import { FileText, Users, ClipboardList, CalendarDays } from "lucide-react";
const stages: Array<{value: ApplicationStage | "all"; label: string}> = [
  { value: "all", label: "All" }, {value:"applied",label:"Applied"}, {value:"under_review",label:"Screening"},
  {value:"shortlisted",label:"Shortlisted"},{value:"interview",label:"Interview"},{value:"offer",label:"Offer"},
  {value:"hired",label:"Hired"},{value:"rejected",label:"Rejected"},
];
const btn = ui.primary;
const secondary = ui.secondary;
const input = ui.field;
const statusText = (status: string) => status.replace(/_/g, " ");
export default function ATSWorkspace() {
  const [stage, setStage] = useState<ApplicationStage | "all">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [jobId, setJobId] = useState("");
  const [screening, setScreening] = useState<ATSFilters["screening"]>();
  const [page, setPage] = useState(1);
  const [checked, setChecked] = useState<string[]>([]);
  /** A new list: what was open or ticked may not be on it. */
  const resetList = (nextPage = 1) => { setPage(nextPage); setSelected(null); setChecked([]); };
  const { data: jobList } = useGetWorkspaceJobsQuery();
  const [note, setNote] = useState("");
  const [offer, setOffer] = useState({ salary: "", currency: "USD", message: "", expiresAt: "" });
  const [interview, setInterview] = useState({ date: "", start_time: "09:00", end_time: "10:00",
    timeZone: "UTC", type: "video" as "video" | "audio" | "in-person", meet_link: "", interviewer: "" });
  const [letChoose, setLetChoose] = useState(true);
  const { data: teamResponse } = useGetTeamQuery();
  const companyTeam = teamResponse?.data.workspace;
  const { data, isLoading, isFetching, isError, refetch } = useGetATSApplicationsQuery({ page, limit: 25, ...(stage === "all" ? {} : { status: stage }),
    ...(jobId ? { jobId } : {}), ...(screening ? { screening } : {}) });
  const [act, { isLoading: saving }] = useUpdateATSMutation();
  const [markViewed] = useMarkApplicationViewedMutation();
  const [schedule, { isLoading: scheduling }] = useScheduleInterviewMutation();
  const applications = useMemo(() => data?.data || [], [data]);
  const pagination = data?.pagination;
  // Moving the last applications off a page leaves it empty; step back to one that exists.
  if (pagination && !isFetching && page > Math.max(1, pagination.totalPages)) setPage(Math.max(1, pagination.totalPages));
  const selectedRows = applications.filter((app) => checked.includes(app._id));
  const current = useMemo(() => applications.find(a => a._id === selected), [applications, selected]);
  const action = async (appId: string, body: ATSAction) => {
    try { await act({applicationId:appId,body}).unwrap(); toast.success("Application updated"); setNote(""); }
    catch (error: any) { toast.error(error?.data?.message || "Unable to update application"); }
  };
  const sendOffer = async (event: React.FormEvent) => {
    event.preventDefault(); if (!current) return;
    if (!offer.expiresAt) return toast.error("Choose an offer expiration date");
    await action(current._id, { action: "offer", salary: Number(offer.salary), currency: offer.currency.toUpperCase(),
      message: offer.message, expiresAt: new Date(`${offer.expiresAt}T23:59:00`).toISOString() });
  };
  const scheduleInterview = async (event: React.FormEvent) => {
    event.preventDefault(); if (!current) return;
    if (interview.end_time <= interview.start_time) return toast.error("End time must be after the start time");
    try { await schedule({ application_id: current._id, job_id: current.job_id._id, interviewee: current.applicant._id,
      date: `${interview.date}T00:00:00.000Z`, start_time: interview.start_time, end_time: interview.end_time, timeZone: interview.timeZone,
      ...(interview.interviewer ? { interviewer: interview.interviewer } : {}),
      type: interview.type, meet_link: interview.meet_link }).unwrap(); toast.success("Interview scheduled"); }
    catch (error: any) { toast.error(error?.data?.message || "Unable to schedule interview"); }
  };
  return <RecruiterLayout><div className="mx-auto max-w-7xl space-y-5 pb-12">
    <header><p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Hiring workspace</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">Applicant tracking</h1>
      <p className="mt-2 text-sm text-gray-600">Screen, shortlist, interview, send offers and hire — with a visible decision history.</p></header>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Application stage filters">
      {stages.map(item => <button key={item.value} onClick={() => { setStage(item.value); resetList(); }} aria-pressed={stage===item.value}
        className={`rounded-full border px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${stage===item.value ? "border-ink bg-ink text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}>{item.label}</button>)}
    </div>
    <div className="flex flex-wrap gap-3">
      <select aria-label="Filter by job" className={`${input} sm:w-64`} value={jobId} onChange={(event) => { setJobId(event.target.value); resetList(); }}>
        <option value="">All jobs</option>{(jobList?.data.jobs || []).filter((job) => job.status !== "draft").map((job) => <option key={job._id} value={job._id}>{job.title}</option>)}</select>
      <select aria-label="Filter by screening result" className={`${input} sm:w-64`} value={screening || ""}
        onChange={(event) => { setScreening((event.target.value || undefined) as ATSFilters["screening"]); resetList(); }}>
        <option value="">Any screening result</option><option value="passed">No missed must-haves</option><option value="flagged">Missed a must-have</option></select>
    </div>
    <BulkActions selected={selectedRows.map((app) => ({ id: app._id, name: app.applicant?.name || "Candidate" }))} onDone={setChecked} />
    {isLoading && <div className="grid gap-3" aria-label="Loading applicants">{[1,2,3].map(x=><div key={x} className="h-20 animate-pulse rounded-xl bg-gray-100" />)}</div>}
    {isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm">Could not load applicants. <button className="underline" onClick={() => refetch()}>Retry</button></div>}
    {!isLoading && !isError && <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(350px,0.85fr)]">
      <section className="overflow-hidden rounded-xl border border-line bg-white" aria-label="Applicant list">
        <div className="flex items-center justify-between border-b border-gray-100 p-5"><h2 className="flex items-center gap-2 font-semibold text-ink"><Users size={18} /> Applications</h2><span className="text-sm text-gray-500">{pagination?.total ?? 0} {pagination?.total === 1 ? "application" : "applications"}</span></div>
        {applications.length > 0 && <label className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 px-5 py-2.5 text-sm text-gray-600">
          <input type="checkbox" className="h-4 w-4 accent-brand" checked={selectedRows.length === applications.length}
            onChange={(event) => setChecked(event.target.checked ? applications.map((app) => app._id) : [])} />Select all on this page</label>}
        {!applications.length && <div className="p-9 text-center text-sm text-gray-500"><ClipboardList className="mx-auto mb-3" />No applications match these filters.</div>}
        <div className="divide-y divide-gray-100">{applications.map(app => <div key={app._id} className={`flex items-start ${selected===app._id ? "bg-brand-50" : ""}`}>
          <input type="checkbox" className="ml-5 mt-6 h-4 w-4 shrink-0 accent-brand" aria-label={`Select ${app.applicant?.name || "candidate"} for ${app.job_id?.title || "job"}`} checked={checked.includes(app._id)}
            onChange={(event) => setChecked((ids) => event.target.checked ? [...ids, app._id] : ids.filter((id) => id !== app._id))} />
          <button onClick={() => { setSelected(app._id); if (!app.viewedAt) void markViewed(app._id); }} aria-pressed={selected===app._id}
          className="w-full min-w-0 p-5 pl-4 text-left hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-semibold text-ink">{app.applicant?.name || "Candidate"}</p>
            <p className="mt-1 truncate text-sm text-gray-600">{app.job_id?.title || "Job"}</p></div><span className="flex shrink-0 flex-col items-end gap-1.5"><span className="rounded-full bg-gray-100 px-2 py-1 text-xs capitalize text-gray-700">{statusText(app.status)}</span>{app.match && <MatchBadge match={app.match} />}</span></div>
          <p className="mt-2 text-xs text-gray-500">Applied {new Date(app.createdAt).toLocaleDateString()}{app.boostPriority === 1 && <span className="ml-2 rounded bg-brand-100 px-2 py-0.5 font-semibold text-brand-700">Highlighted</span>}{app.screeningFlagged && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Missed a must-have</span>}{app.referredBy && <span className="ml-2">Referred by {app.referredBy}</span>}{app.tests?.map((test) => test.status === "submitted" && <span key={test._id} className={`ml-2 rounded px-2 py-0.5 font-semibold ${test.passed ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-700"}`}>{test.title}: {test.score}%</span>)}</p>
        </button></div>)}</div>
        {pagination && pagination.totalPages > 1 && <nav aria-label="Application pages" className="flex items-center justify-between border-t border-gray-100 p-4 text-sm text-gray-600">
          <button className={`${secondary} disabled:opacity-50`} disabled={page <= 1 || isFetching} onClick={() => resetList(page - 1)}>Previous</button>
          Page {pagination.page} of {pagination.totalPages}
          <button className={`${secondary} disabled:opacity-50`} disabled={page >= pagination.totalPages || isFetching} onClick={() => resetList(page + 1)}>Next</button></nav>}
      </section>
      <aside className="self-start rounded-xl border border-line bg-white p-5" aria-label="Application details">
        {!current ? <div className="py-14 text-center text-sm text-gray-500"><FileText className="mx-auto mb-3" />Choose an applicant to review their information.</div> : <div className="space-y-5">
          <header className="border-b border-gray-100 pb-4"><p className="text-xl font-semibold text-ink">{current.applicant?.name}</p>
            <p className="text-sm text-gray-600">{current.applicant?.email}</p><p className="mt-1 text-xs text-gray-500">{current.job_id?.title}{current.referredBy ? ` · referred by ${current.referredBy}` : ""}</p>
            <SecureAssetLink reference={current.resume_url} className={`${secondary} mt-3 inline-flex items-center gap-2`}><FileText size={16}/> View secure resume</SecureAssetLink>
          </header>
          {current.match && <div><h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">Profile match <MatchBadge match={current.match} /></h3>
            <MatchSkills match={current.match} missingLabel="Not on their profile" /></div>}
          {!!current.screeningAnswers?.length && <div><h3 className="mb-2 text-sm font-semibold text-ink">Screening answers</h3>
            <dl className="space-y-2">{current.screeningAnswers.map((row) => <div key={row.questionId} className={`rounded-md p-3 text-sm ${row.passed === false ? "bg-amber-50" : "bg-gray-50"}`}>
              <dt className="text-gray-500">{row.question}</dt><dd className="mt-0.5 whitespace-pre-wrap font-medium text-gray-800">{answerText(row)}
                {row.passed !== undefined && <span className={`ml-2 text-xs font-semibold ${row.passed ? "text-emerald-700" : "text-amber-800"}`}>{row.passed ? "Meets must-have" : "Misses must-have"}</span>}</dd></div>)}</dl></div>}
          {(!!current.tests?.length || !["hired","rejected"].includes(current.status)) && <div><h3 className="mb-2 text-sm font-semibold text-ink">Skill tests</h3>
            {!!current.tests?.length && <ul className="mb-3 space-y-1 text-sm">{current.tests.map((test) => <li key={test._id} className="flex justify-between gap-3 rounded-md bg-gray-50 p-3"><span className="font-medium text-gray-800">{test.title}</span>
              <span className={test.passed ? "font-semibold text-emerald-700" : "text-gray-600"}>{test.status === "submitted" ? `${test.score}% · ${test.passed ? "passed" : "not passed"}` : test.status === "active" ? "Taking it now" : test.status === "invited" ? "Not started" : "Ran out of time"}</span></li>)}</ul>}
            {!["hired","rejected","offer"].includes(current.status) && <SendTest key={current._id} people={[{ id: current._id, name: current.applicant?.name || "Candidate" }]} />}</div>}
          {current.cover_letter && <div><h3 className="mb-2 text-sm font-semibold">Cover letter</h3><p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-gray-600">{current.cover_letter}</p></div>}
          {!(["hired","rejected"].includes(current.status)) && <div><h3 className="mb-2 text-sm font-semibold text-ink">Advance application</h3>
            <div className="flex flex-wrap gap-2">{(current.allowedTransitions || []).map(next=><button key={next} className={secondary} disabled={saving}
              onClick={async () => { if (next === "rejected" && !await confirmAction({ title: "Reject this application?", description: "The candidate will be told.", confirmLabel: "Reject", danger: true })) return; void action(current._id,{action:"stage",status:next}); }}>{statusText(next)}</button>)}</div>
            {!current.allowedTransitions?.length && <p className="mt-2 text-xs text-gray-500">No further stage changes are permitted for this application.</p>}
          </div>}
          <div><h3 className="mb-2 text-sm font-semibold text-ink">Private hiring notes</h3>
            <div className="space-y-2">{(current.internalNotes || []).map((n,i)=><p className="rounded-md bg-gray-50 p-3 text-sm text-gray-700" key={i}>{n.text}<span className="mt-1 block text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</span></p>)}</div>
            <form className="mt-3 flex flex-col gap-2" onSubmit={e=>{e.preventDefault();void action(current._id,{action:"note",text:note});}}>
              <label htmlFor="note" className="sr-only">Internal note</label><textarea id="note" className={`${input} min-h-20`} maxLength={3000} value={note} required onChange={e=>setNote(e.target.value)} placeholder="Visible only to authorized hiring team members" />
              <button className={btn} disabled={saving}>Save internal note</button></form>
          </div>
          {current.status === "offer" && current.offer && <div className="rounded-lg border border-brand-100 bg-brand-50 p-4 text-sm">
            <p className="font-semibold text-ink">Offer {current.canSendOffer ? "expired" : current.offer.status}</p><p>{current.offer.currency} {current.offer.salary?.toLocaleString()}</p>
            <p className="text-xs text-gray-600">Expires {new Date(current.offer.expiresAt).toLocaleDateString()}</p>
          </div>}
          {(current.canSendOffer ?? ["under_review","shortlisted","interview"].includes(current.status)) && <form onSubmit={sendOffer} className="space-y-3 border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-ink">{current.status === "offer" ? "Send a new offer" : "Send an offer"}</h3>
            <div className="grid grid-cols-[1fr_110px] gap-2"><label className="text-xs">Salary<input className={`${input} mt-1`} type="number" min="0" required value={offer.salary} onChange={e=>setOffer({...offer,salary:e.target.value})}/></label>
            <label className="text-xs">Currency<input className={`${input} mt-1 uppercase`} pattern="[A-Z]{3}" maxLength={3} value={offer.currency} required onChange={e=>setOffer({...offer,currency:e.target.value.toUpperCase()})}/></label></div>
            <label className="block text-xs">Response deadline<input className={`${input} mt-1`} type="date" required min={new Date().toISOString().slice(0,10)} value={offer.expiresAt} onChange={e=>setOffer({...offer,expiresAt:e.target.value})}/></label>
            <label className="block text-xs">Message<textarea className={`${input} mt-1`} maxLength={4000} value={offer.message} onChange={e=>setOffer({...offer,message:e.target.value})}/></label>
            <button className={btn} disabled={saving}>Send offer</button></form>}
          {["under_review","shortlisted","interview"].includes(current.status) && <div className="space-y-3 border-t border-gray-100 pt-4">
            <h3 className="flex items-center gap-2 font-semibold text-ink"><CalendarDays size={17}/> Schedule interview</h3>
            <div role="group" aria-label="Who picks the time" className="flex gap-2">{([[true, "Let the candidate choose"], [false, "Set the time myself"]] as const).map(([value, label]) => <button key={label} type="button" aria-pressed={letChoose === value} onClick={() => setLetChoose(value)}
              className={`flex-1 rounded-full border px-3 py-2 text-xs font-semibold ${letChoose === value ? "border-ink bg-brand-50 text-ink" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}>{label}</button>)}</div>
            {letChoose ? <OfferTimes key={current._id} applicationId={current._id} /> : <form className="space-y-2" onSubmit={scheduleInterview}>
            <div className="grid grid-cols-2 gap-2"><label className="col-span-2 text-xs">Date<input required type="date" className={`${input} mt-1`} min={new Date().toISOString().slice(0,10)} value={interview.date} onChange={e=>setInterview({...interview,date:e.target.value})}/></label>
              <label className="text-xs">Start<input required type="time" className={`${input} mt-1`} value={interview.start_time} onChange={e=>setInterview({...interview,start_time:e.target.value})}/></label>
              <label className="text-xs">End<input required type="time" className={`${input} mt-1`} value={interview.end_time} onChange={e=>setInterview({...interview,end_time:e.target.value})}/></label></div>
            <label className="block text-xs">Time zone (IANA, e.g. Asia/Dhaka)
              <input className={`${input} mt-1`} required maxLength={64} value={interview.timeZone}
                onChange={e => setInterview({...interview, timeZone: e.target.value})} list="jobhub-time-zones" />
            </label>
            <select aria-label="Interview type" className={input} value={interview.type} onChange={e=>setInterview({...interview,type:e.target.value as typeof interview.type})}><option value="video">Video</option><option value="audio">Audio</option><option value="in-person">In person</option></select>
            {companyTeam && <label className="text-xs font-medium text-gray-600">Assigned interviewer
              <select className={`${input} mt-1`} aria-label="Assigned interviewer" value={interview.interviewer}
                onChange={event=>setInterview({...interview,interviewer:event.target.value})}>
                <option value="">Assign to myself</option>
                <option value={companyTeam.company.userId}>Company owner</option>
                {companyTeam.members.filter(m=>m.status === "active" && !!m.userId).map(m=><option key={m._id} value={m.userId}>{m.email} ({m.role})</option>)}
              </select></label>}
            <input className={input} aria-label="Meeting link" placeholder="Meeting link (optional)" value={interview.meet_link} onChange={e=>setInterview({...interview,meet_link:e.target.value})}/>
            <button className={btn} disabled={scheduling}>Schedule interview</button></form>}
            <datalist id="jobhub-time-zones"><option value="UTC"/><option value="Asia/Dhaka"/><option value="America/New_York"/><option value="America/Los_Angeles"/><option value="Europe/London"/><option value="Asia/Dubai"/></datalist></div>}
          <section className="border-t border-gray-100 pt-4"><h3 className="mb-3 font-semibold text-ink">Stage history</h3>
            <ol className="space-y-2">{(current.stageHistory||[]).map((h,i)=><li key={i} className="border-l border-line-strong pl-3 text-sm text-gray-700">
              <span className="font-medium capitalize">{statusText(h.to)}</span><span className="ml-2 text-xs text-gray-500">{new Date(h.at).toLocaleString()}</span>{h.note && <p className="text-xs text-gray-500">{h.note}</p>}</li>)}</ol>
            {!current.stageHistory?.length && <p className="text-sm text-gray-500">No recorded transitions for this legacy application.</p>}
          </section>
        </div>}
      </aside>
    </div>}
  </div></RecruiterLayout>;
}
