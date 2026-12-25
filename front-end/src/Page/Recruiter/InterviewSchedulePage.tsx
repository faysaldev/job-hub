"use client";
import { useState } from "react";
import { CalendarDays, Clock, ExternalLink, Star, UserRound, Video } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/src/components/feedback/StateViews";
import InterviewScorecard, { ADVICE, type Scorecard } from "@/src/components/hiring/InterviewScorecard";
import CalendarButton from "@/src/components/interviews/CalendarButton";
import InterviewFields, { type InterviewPlan } from "@/src/components/interviews/InterviewFields";
import OpenInvites from "@/src/components/interviews/OpenInvites";
import { ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { Fact } from "@/src/components/public/DetailHeader";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { hasEnded } from "@/src/lib/interviewTimes";
import { useGetMyInterviewsQuery, useRescheduleInterviewMutation, useUpdateInterviewStatusMutation } from "@/src/redux/features/interviews/interviewsApi";

interface Row { _id: string; date: string; start_time: string; end_time: string; timeZone?: string; startAt?: string; endAt?: string; type: InterviewPlan["type"]; status: string; meet_link?: string;
  job_id?: { title?: string } | null; interviewee?: { name?: string } | null; interviewer?: string | { _id: string; name?: string } | null; scorecard?: Scorecard }
const when = (row: Row) => Date.parse(row.startAt || row.date), who = (row: Row) => row.interviewee?.name || "Candidate";
const interviewerId = (row: Row) => (typeof row.interviewer === "object" ? row.interviewer?._id : row.interviewer) || "";

function InterviewCard({ row, mine, onMove, onRate }: { row: Row; mine: boolean; onMove: () => void; onRate: () => void }) {
  const [update, { isLoading }] = useUpdateInterviewStatusMutation();
  const start = new Date(row.startAt || row.date), zone = row.startAt ? undefined : "UTC", ended = hasEnded(row), open = row.status === "scheduled";
  const time = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const setStatus = async (status: "completed" | "cancelled") => {
    if (status === "cancelled" && !await confirmAction({ title: "Cancel this interview?", description: "The candidate will be told.", confirmLabel: "Cancel interview", danger: true })) return;
    try { await update({ interviewId: row._id, status }).unwrap(); toast.success(status === "completed" ? "Marked as done" : "Interview cancelled"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The interview could not be changed")); }
  };
  return (
    <li className={`${ui.card} flex flex-wrap items-start gap-4`}>
      <span className="grid w-16 shrink-0 rounded-xl bg-brand-50 py-2.5 text-center text-brand-800"><span className="text-xs font-medium">{start.toLocaleDateString(undefined, { month: "short", timeZone: zone })}</span><span className="text-2xl leading-tight font-semibold">{start.toLocaleDateString(undefined, { day: "numeric", timeZone: zone })}</span></span>
      <div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">{who(row)}</h3>{!open && <Badge variant={row.status === "completed" ? "success" : "secondary"}>{row.status === "completed" ? "Done" : "Cancelled"}</Badge>}</div>
        <p className="text-sm text-ink-soft">{row.job_id?.title || "Interview"}</p>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft"><Fact icon={Clock}>{row.startAt ? `${time(row.startAt)}${row.endAt ? ` to ${time(row.endAt)}` : ""}, your time` : `${row.start_time} to ${row.end_time} (${row.timeZone || "UTC"})`}</Fact>
          <Fact icon={Video}>{row.type === "in-person" ? "In person" : row.type === "audio" ? "Phone call" : "Video call"}</Fact>{typeof row.interviewer === "object" && row.interviewer?.name && <Fact icon={UserRound}>{mine ? "With you" : `With ${row.interviewer.name}`}</Fact>}
          {row.scorecard?.overall && <Fact icon={Star}>{row.scorecard.overall} of 5, {ADVICE[row.scorecard.recommendation]?.toLowerCase()}</Fact>}</ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {open && !ended && row.meet_link && /^https:\/\//i.test(row.meet_link) && <Button asChild size="sm"><a href={row.meet_link} target="_blank" rel="noopener noreferrer"><ExternalLink />Join</a></Button>}
          {open && ended && <Button size="sm" loading={isLoading} onClick={() => void setStatus("completed")}>Mark as done</Button>}
          {mine && row.status !== "cancelled" && (ended || !open) && <Button size="sm" variant="outline" onClick={onRate}><Star />{row.scorecard?.overall ? "Change rating" : "Rate"}</Button>}
          {open && !ended && row.startAt && <CalendarButton interviewId={row._id} size="sm" />}
          {open && <Button size="sm" variant="outline" onClick={onMove}>Reschedule</Button>}
          {open && !ended && <Button size="sm" variant="outline" disabled={isLoading} onClick={() => void setStatus("completed")}>Mark as done</Button>}
          {open && <Button size="sm" variant="ghost" className="text-destructive" disabled={isLoading} onClick={() => void setStatus("cancelled")}>Cancel interview</Button>}</div></div>
    </li>
  );
}

function Reschedule({ row, onClose }: { row: Row; onClose: () => void }) {
  const [plan, setPlan] = useState<InterviewPlan>({ date: new Date(row.date).toISOString().slice(0, 10), start_time: row.start_time, end_time: row.end_time, timeZone: row.timeZone || "UTC", type: row.type, meet_link: row.meet_link || "", interviewer: interviewerId(row) });
  const [move, { isLoading }] = useRescheduleInterviewMutation();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (plan.end_time <= plan.start_time) { toast.error("The end must be after the start"); return; }
    const { date, start_time, end_time, timeZone, meet_link, interviewer } = plan;
    try { await move({ interviewId: row._id, date, start_time, end_time, timeZone, meet_link, ...(interviewer ? { interviewer } : {}) }).unwrap(); toast.success("New time saved. The candidate will be told."); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The new time could not be saved")); }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent><form onSubmit={submit} className="space-y-5">
      <DialogHeader className="text-left"><DialogTitle>Reschedule the interview</DialogTitle><DialogDescription>{who(row)}, {row.job_id?.title || "Interview"}</DialogDescription></DialogHeader>
      <InterviewFields plan={plan} onChange={setPlan} existing /><DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Keep the old time</Button><Button loading={isLoading}>Save new time</Button></DialogFooter></form></DialogContent></Dialog>
  );
}

export default function InterviewSchedulePage() {
  const { user } = useAuth(), { data = [], isLoading, isError, refetch } = useGetMyInterviewsQuery({ role: "interviewer" });
  const [moving, setMoving] = useState<Row | null>(null), [rating, setRating] = useState<Row | null>(null);
  const rows = data as unknown as Row[], open = rows.filter((row) => row.status === "scheduled");
  const groups = [
    { id: "finish", title: "Over, not closed yet", rows: open.filter((row) => hasEnded(row)).sort((a, b) => when(b) - when(a)) },
    { id: "ahead", title: "Coming up", rows: open.filter((row) => !hasEnded(row)).sort((a, b) => when(a) - when(b)) },
    { id: "earlier", title: "Earlier", rows: rows.filter((row) => row.status !== "scheduled").sort((a, b) => when(b) - when(a)) },
  ];
  return (
    <RecruiterLayout><div className="space-y-8">
      <PageHeader kicker="Hiring" title="Interviews">Join, move or close interviews, and rate the ones you held. New ones are planned from an applicant&rsquo;s page.</PageHeader>
      <OpenInvites />
      <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your interviews" />
      {!isLoading && !isError && (!rows.length ? <EmptyState icon={<CalendarDays size={22} aria-hidden="true" />} title="No interviews yet" description="Open an applicant and offer times, or set one yourself." actionLabel="See applicants" actionHref="/recruiter/applicants" />
        : groups.map((group) => (group.rows.length > 0 || group.id === "ahead") && <section key={group.id} aria-labelledby={group.id} className="space-y-4"><h2 id={group.id} className={ui.h2}>{group.title}</h2>
          {group.rows.length ? <ul className="space-y-4">{group.rows.map((row) => <InterviewCard key={row._id} row={row} mine={interviewerId(row) === user?._id} onMove={() => setMoving(row)} onRate={() => setRating(row)} />)}</ul> : <p className="text-sm text-ink-soft">Nothing planned.</p>}</section>))}
      {moving && <Reschedule row={moving} onClose={() => setMoving(null)} />}
      {rating && <InterviewScorecard interviewId={rating._id} name={who(rating)} saved={rating.scorecard} onClose={() => setRating(null)} />}
    </div></RecruiterLayout>
  );
}
