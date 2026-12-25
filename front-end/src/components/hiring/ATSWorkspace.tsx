"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, ClipboardCheck, Mail, Search } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { groupOf, STAGE_GROUPS } from "@/src/components/common/StageCounts";
import { STAGE_STEPS } from "@/src/components/common/StageLine";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { Panel, Who, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useAuth } from "@/src/hooks/useAuth";
import { PLACES, useMoveApplicant } from "@/src/hooks/useMoveApplicant";
import { applicantNote, type NoteTone } from "@/src/lib/applicantNote";
import { clockTime, comingDay, pastDay, shortPast, untilDay } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { talkText } from "@/src/lib/talks";
import { useGetATSApplicationsQuery, type ATSApplication, type ATSFilters } from "@/src/redux/features/hiring/hiringApi";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import ApplicantWindow, { type ApplicantStep } from "./ApplicantWindow";
import SendMany from "./SendMany";

type Filters = Pick<ATSFilters, "q" | "jobId" | "screening">;
type Open = { step: ApplicantStep; row: ATSApplication } | null;
const TONES: Record<NoteTone, string> = { plain: "text-ink-soft", brand: "text-brand-700", ok: "text-ok", warn: "text-warn" };
const say = { shortPast, pastDay, comingDay, clockTime, untilDay, talk: talkText };
const useNote = (row: ATSApplication) => applicantNote(row, say, useAuth().user?._id);
const Note = ({ text, tone = "plain" }: { text?: string; tone?: NoteTone }) => text ? <p className={`text-note ${TONES[tone]}`}>{text}</p> : null;

function Move({ row, onOpen }: { row: ATSApplication; onOpen: (open: Open) => void }) {
  const { targets, move, busy } = useMoveApplicant(row), name = row.applicant?.name || "Candidate";
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={busy} aria-label={`Move ${name}${row.job_id?.title ? `, ${row.job_id.title}` : ""}`}>Move</Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    {targets.map((stage) => <DropdownMenuItem key={stage} variant={stage === "rejected" ? "destructive" : undefined} onSelect={() => { if (stage === "offer" || stage === "rejected") onOpen({ step: stage === "offer" ? "offer" : "reject", row }); else void move(stage); }}>{stage === "offer" && row.canChangeOffer ? "Change the offer" : PLACES[stage]}</DropdownMenuItem>)}
    {["applied", "under_review", "shortlisted", "interview"].includes(row.status) && <DropdownMenuItem onSelect={() => onOpen({ step: "plan", row })}>Plan an interview</DropdownMenuItem>}
    {!targets.length && <DropdownMenuItem asChild><Link href={`/recruiter/applicants/${row._id}`}>Open</Link></DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>;
}
const Extra = ({ row }: { row: ATSApplication }) => <>{row.boostPriority === 1 && <Badge variant="secondary">Highlighted</Badge>}{row.referredBy && <Badge variant="secondary">Sent by a friend</Badge>}</>;
function PersonCard({ row, job, onOpen }: { row: ATSApplication; job: boolean; onOpen: (open: Open) => void }) {
  const name = row.applicant?.name || "Candidate", { when, text, tone } = useNote(row);
  return <li className="flex flex-col gap-2.5 rounded-xl border border-line bg-white p-3.5 shadow-sm"><div className="flex items-center gap-2.5"><Avatar name={name} src={row.applicant?.image} className="size-9" /><div className="min-w-0 flex-1"><Link href={`/recruiter/applicants/${row._id}`} className="block text-field leading-snug font-bold wrap-break-word text-ink hover:text-brand">{name}</Link><p className="text-note text-ink-soft">{when}</p></div></div>
    {job && <p className="text-note wrap-break-word text-ink-soft">{row.job_id?.title}</p>}
    <div className="flex items-center justify-between gap-1.5">{row.match ? <Badge variant="brand">{row.match.score}% fit</Badge> : <span />}<Move row={row} onOpen={onOpen} /></div>
    {(row.boostPriority === 1 || row.referredBy) && <div className="flex flex-wrap gap-1.5"><Extra row={row} /></div>}<Note text={text} tone={tone} /></li>;
}
function Column({ index, filters, onOpen }: { index: number; filters: Filters; onOpen: (open: Open) => void }) {
  const [limit, setLimit] = useState(5), { data, isFetching, isError, refetch } = useGetATSApplicationsQuery({ ...filters, status: STAGE_GROUPS[index].join(","), limit }, { refetchOnMountOrArgChange: true });
  const rows = data?.data || [], total = data?.pagination.total || 0;
  return <section aria-labelledby={`step-${index}`} aria-busy={isFetching} className="flex min-w-0 flex-col gap-2.5 rounded-2xl bg-gray-100 p-3"><div className="flex items-center justify-between gap-2"><h2 id={`step-${index}`} className="text-field font-bold text-ink">{STAGE_STEPS[index]}</h2>{data && <span className="text-sm font-bold text-ink-soft">{total}</span>}</div>
    {isError ? <button type="button" className={`min-h-11 cursor-pointer text-sm ${textLink}`} onClick={() => void refetch()}>Not loaded. Try again</button> : !data ? <div aria-hidden="true" className="h-28 animate-pulse rounded-xl bg-white/70" />
      : rows.length ? <ul className="flex flex-col gap-2.5">{rows.map((row) => <PersonCard key={row._id} row={row} job={!filters.jobId} onOpen={onOpen} />)}</ul> : <p className="px-2.5 py-5.5 text-center text-note text-ink-soft">{index === 4 ? "People land here when they accept your offer." : "Nobody here."}</p>}
    {total > rows.length && rows.length > 0 && limit < 100 && <button type="button" disabled={isFetching} onClick={() => setLimit(Math.min(100, limit + 20))} className={`min-h-11 cursor-pointer text-sm ${textLink}`}>Show {Math.min(total - rows.length, 100 - rows.length)} more</button>}</section>;
}
function ListRow({ row, onOpen }: { row: ATSApplication; onOpen: (open: Open) => void }) {
  const name = row.applicant?.name || "Candidate", { when, text, tone } = useNote(row), step = groupOf(row.status);
  return <TableRow><TableCell><Who picture={<Avatar name={name} src={row.applicant?.image} className="size-10.5" />} name={<Link href={`/recruiter/applicants/${row._id}`} className="hover:text-brand">{name}</Link>} note={row.job_id?.title} /></TableCell>
    <TableCell><Badge variant={row.status === "hired" ? "success" : step > 0 ? "brand" : "secondary"}>{step < 0 ? "Not selected" : STAGE_STEPS[step]}</Badge></TableCell><TableCell>{row.match ? `${row.match.score}%` : "Not known"}</TableCell><TableCell>{when}<Note text={text} tone={tone} /></TableCell><TableCell><Move row={row} onOpen={onOpen} /></TableCell></TableRow>;
}
function List({ filters, stage, onOpen }: { filters: Filters; stage: number; onOpen: (open: Open) => void }) {
  const [page, setPage] = useState(1), { data, isLoading, isFetching, isError, refetch } = useGetATSApplicationsQuery({ ...filters, ...(stage >= 0 ? { status: STAGE_GROUPS[stage].join(",") } : {}), page, limit: 25 }, { refetchOnMountOrArgChange: true });
  if (data && !isFetching && page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
  if (!data) return <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="applicants" />;
  if (!data.data.length) return <Panel as="div"><p className="text-field text-ink-soft">Nobody here.</p></Panel>;
  return <><Table label="Applicants" className={`min-w-200 ${isFetching ? "opacity-70" : ""}`}><thead><tr><TableHead className="w-[36%]">Person</TableHead><TableHead className="w-[14%]">Step</TableHead><TableHead className="w-[10%]">Fit</TableHead><TableHead>Now</TableHead><TableHead className="w-[12%]"><span className="sr-only">Move</span></TableHead></tr></thead><tbody>{data.data.map((row) => <ListRow key={row._id} row={row} onOpen={onOpen} />)}</tbody></Table><Pager bare pagination={data.pagination} busy={isFetching} onPage={setPage} /></>;
}
function NotSelected({ filters, onOpen }: { filters: Filters; onOpen: (open: Open) => void }) {
  const [shown, setShown] = useState(false), [limit, setLimit] = useState(10), { data } = useGetATSApplicationsQuery({ ...filters, status: "rejected", limit });
  const total = data?.pagination.total || 0;
  if (!total) return null;
  return <details open={shown} onToggle={(event) => setShown(event.currentTarget.open)} className="group rounded-2xl border border-line bg-white px-5 py-4"><summary className="flex cursor-pointer list-none items-center gap-2 text-field font-bold text-ink [&::-webkit-details-marker]:hidden"><ChevronRight aria-hidden="true" className="size-4 transition-transform group-open:rotate-90" />Not selected, {counted(total, "person", "people")}</summary>
    {shown && <><ul className="mt-3 divide-y divide-line">{data!.data.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><Who picture={<Avatar name={row.applicant?.name} src={row.applicant?.image} className="size-9" />} name={<Link href={`/recruiter/applicants/${row._id}`} className="hover:text-brand">{row.applicant?.name || "Candidate"}</Link>} note={`${row.job_id?.title}, applied ${pastDay(row.createdAt)}`} /><Move row={row} onOpen={onOpen} /></li>)}</ul>
      {total > limit && limit < 100 && <button type="button" onClick={() => setLimit(limit + 30)} className={`min-h-11 cursor-pointer text-sm ${textLink}`}>Show more</button>}</>}</details>;
}

export default function ATSWorkspace() { return <RecruiterLayout><Applicants /></RecruiterLayout>; }
function Applicants() {
  const router = useRouter(), address = useSearchParams(), jobId = address.get("job") || "", q = address.get("q") || "", answers = address.get("answers") === "good" ? "passed" as const : address.get("answers") === "missed" ? "flagged" as const : undefined;
  const stage = STAGE_GROUPS.findIndex((group) => group.includes(address.get("stage") || "")), list = stage >= 0 || address.get("view") === "list", [open, setOpen] = useState<Open>(null), [many, setMany] = useState<"message" | "test" | null>(null);
  const [text, setText] = useState(q), [seen, setSeen] = useState(q), [sent, setSent] = useState(q), timer = useRef(0);
  const go = (next: Record<string, string>) => { const params = new URLSearchParams(window.location.search); for (const [key, value] of Object.entries(next)) if (value) params.set(key, value); else params.delete(key); router.replace(`/recruiter/applicants${params.size ? `?${params}` : ""}`, { scroll: false }); };
  // The search box in the top bar writes to the same address.
  if (q !== seen) { setSeen(q); if (q !== sent) { setSent(q); setText(q); } }
  const type = (value: string) => { setText(value); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { setSent(value.trim()); go({ q: value.trim() }); }, 350); };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const { data: jobs } = useGetWorkspaceJobsQuery({ limit: 50 }), filters: Filters = { ...(jobId ? { jobId } : {}), ...(q ? { q } : {}), ...(answers ? { screening: answers } : {}) };
  const { data: all } = useGetATSApplicationsQuery({ ...filters, limit: 1 }, { refetchOnMountOrArgChange: true }), total = all?.pagination.total, job = jobs?.data.jobs.find((row) => row._id === jobId);
  return <div className="flex flex-col gap-6">
    <PageHeader title="Applicants" action={<><Button variant="outline" onClick={() => setMany("message")}><Mail />Message several</Button><Button variant="outline" onClick={() => setMany("test")}><ClipboardCheck />Send a test</Button></>}>{job?.title || "All jobs"}{total !== undefined && `, ${counted(total, "person", "people")}`}</PageHeader>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <NativeSelect aria-label="Job" className="w-auto max-w-full sm:max-w-65" value={jobId} onChange={(event) => go({ job: event.target.value })}><option value="">All jobs</option>{(jobs?.data.jobs || []).filter((row) => row.status !== "draft").map((row) => <option key={row._id} value={row._id}>{row.title}</option>)}{jobId && jobs && !job && <option value={jobId}>This job</option>}</NativeSelect>
      <NativeSelect aria-label="Answers" className="w-auto" value={address.get("answers") || ""} onChange={(event) => go({ answers: event.target.value })}><option value="">Any answers</option><option value="good">Good answers only</option><option value="missed">An answer does not fit</option></NativeSelect>
      <div className="relative w-full sm:w-60.5"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-soft" /><Input type="search" aria-label="Find a person" placeholder="Find a person" maxLength={100} value={text} onChange={(event) => type(event.target.value)} className="pl-10.5" /></div></div>
      <Tabs value={list ? "list" : "board"} onValueChange={(value) => go({ view: value === "list" ? "list" : "", stage: "" })}><TabsList aria-label="View"><TabsTrigger value="board">Board</TabsTrigger><TabsTrigger value="list">List</TabsTrigger></TabsList></Tabs></div>
    {list && stage >= 0 && <p className="flex flex-wrap items-center gap-2 text-field text-ink-soft">Only people in {STAGE_STEPS[stage]}.<button type="button" className={`cursor-pointer ${textLink}`} onClick={() => go({ stage: "", view: "list" })}>Show everyone</button></p>}
    {total === 0 && !q && !answers ? <Panel as="div"><p className="text-field text-ink-soft">{jobId ? "Nobody has applied for this job yet." : "Nobody has applied yet."} People land here when they apply. <Link href="/recruiter/jobs" className={textLink}>See your jobs</Link></p></Panel>
      : list ? <List key={JSON.stringify([filters, stage])} filters={filters} stage={stage} onOpen={setOpen} />
        : <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"><div className="grid min-w-250 grid-cols-[repeat(5,minmax(190px,1fr))] gap-3">{STAGE_STEPS.map((step, index) => <Column key={`${step}${JSON.stringify(filters)}`} index={index} filters={filters} onOpen={setOpen} />)}</div></div>}
    {!list && <NotSelected filters={filters} onOpen={setOpen} />}
    {open && <ApplicantWindow step={open.step} id={open.row._id} onClose={() => setOpen(null)} />}
    {many && <SendMany what={many} jobId={jobId || undefined} onClose={() => setMany(null)} />}
  </div>;
}
