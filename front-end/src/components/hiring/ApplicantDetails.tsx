"use client";
import { useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { toast } from "sonner";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import Avatar from "@/src/components/common/Avatar";
import InterviewFields, { newPlan } from "@/src/components/interviews/InterviewFields";
import OfferTimes from "@/src/components/interviews/OfferTimes";
import MatchBadge, { MatchSkills } from "@/src/components/matching/MatchBadge";
import SendTest from "@/src/components/skill-tests/SendTest";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { answerText } from "@/src/lib/screening";
import { stageOf } from "@/src/lib/stages";
import { useUpdateATSMutation, type ATSAction } from "@/src/redux/features/applications/applicationsApi";
import type { ATSApplication } from "@/src/redux/features/hiring/hiringApi";
import { useScheduleInterviewMutation } from "@/src/redux/features/interviews/interviewsApi";

const MOVES: Record<string, string> = { under_review: "Move to review", shortlisted: "Shortlist", interview: "Move to interview", hired: "Mark as hired", rejected: "Reject" };
const testResult = (test: NonNullable<ATSApplication["tests"]>[number]) => test.status === "submitted" ? `${test.score}%, ${test.passed ? "passed" : "not passed"}` : test.status === "active" ? "Taking it now" : test.status === "invited" ? "Not started" : "Ran out of time";
const Part = ({ title, children }: { title: React.ReactNode; children: React.ReactNode }) => <section><h3 className="mb-3 font-semibold text-ink">{title}</h3>{children}</section>;

/** One applicant. Give it the application's id as key, so notes and forms never carry over to the next person. */
export default function ApplicantDetails({ application, onBack }: { application: ATSApplication; onBack: () => void }) {
  const [act, { isLoading: saving }] = useUpdateATSMutation(), [schedule, { isLoading: scheduling }] = useScheduleInterviewMutation();
  const [note, setNote] = useState(""), [offer, setOffer] = useState({ salary: "", currency: "USD", message: "", expiresAt: "" });
  const [plan, setPlan] = useState(newPlan), [letChoose, setLetChoose] = useState(true);
  const name = application.applicant?.name || "Candidate", stage = stageOf(application.status), closed = ["hired", "rejected"].includes(application.status);
  const run = async (body: ATSAction, done: string) => {
    try { await act({ applicationId: application._id, body }).unwrap(); toast.success(done); return true; }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The application could not be changed")); return false; }
  };
  const move = async (next: NonNullable<ATSApplication["allowedTransitions"]>[number]) => {
    if (next === "rejected" && !await confirmAction({ title: "Reject this application?", description: "The candidate will be told.", confirmLabel: "Reject", danger: true })) return;
    if (next === "hired" && !await confirmAction({ title: `Mark ${name} as hired?`, description: "They will be told that they got the job.", confirmLabel: "Mark as hired" })) return;
    void run({ action: "stage", status: next }, `${name} is now in: ${stageOf(next).label}`);
  };
  const sendOffer = (event: React.FormEvent) => {
    event.preventDefault();
    void run({ action: "offer", salary: Number(offer.salary), currency: offer.currency.toUpperCase(), message: offer.message, expiresAt: new Date(`${offer.expiresAt}T23:59:00`).toISOString() }, "Offer sent");
  };
  const planInterview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (plan.end_time <= plan.start_time) { toast.error("The end must be after the start"); return; }
    const { interviewer, date, ...rest } = plan;
    try { await schedule({ application_id: application._id, job_id: application.job_id._id, interviewee: application.applicant._id, date: `${date}T00:00:00.000Z`, ...rest, ...(interviewer ? { interviewer } : {}) }).unwrap(); toast.success("Interview planned. The candidate will be told."); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The interview could not be planned")); }
  };
  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-3 -ml-3 lg:hidden" onClick={onBack}><ArrowLeft />All applicants</Button>
      <header className="flex items-start gap-4"><Avatar name={name} src={application.applicant?.image} className="size-14 text-lg" />
        <div className="min-w-0 flex-1"><h2 className="text-xl font-semibold wrap-break-word text-ink">{name}</h2><p className="text-sm break-all text-ink-soft">{application.applicant?.email}</p><p className="mt-1 text-sm text-ink-soft">{application.job_id?.title}{application.referredBy ? `, referred by ${application.referredBy}` : ""}</p></div>
        <Badge variant={stage.badge}>{stage.label}</Badge></header>
      <SecureAssetLink reference={application.resume_url} className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}><FileText />View resume</SecureAssetLink>
      <Tabs defaultValue="application" className="mt-5 gap-6">
        <TabsList className="w-full"><TabsTrigger value="application" className="flex-1">Application</TabsTrigger><TabsTrigger value="next" className="flex-1">Next step</TabsTrigger><TabsTrigger value="notes" className="flex-1">Notes{!!application.internalNotes?.length && ` (${application.internalNotes.length})`}</TabsTrigger></TabsList>
        <TabsContent value="application" className="space-y-7">
          {application.match && <Part title={<span className="flex items-center gap-2">Profile match<MatchBadge match={application.match} /></span>}><MatchSkills match={application.match} missingLabel="Not on their profile" /></Part>}
          {!!application.screeningAnswers?.length && <Part title="Answers to your questions"><dl className="space-y-2">{application.screeningAnswers.map((row) => <div key={row.questionId} className={`rounded-xl p-3.5 text-sm ${row.passed === false ? "bg-amber-50" : "bg-canvas"}`}><dt className="text-ink-soft">{row.question}</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium whitespace-pre-wrap text-ink">{answerText(row)}{row.passed !== undefined && <Badge variant={row.passed ? "success" : "warning"}>{row.passed ? "Meets must have" : "Misses must have"}</Badge>}</dd></div>)}</dl></Part>}
          {!!application.tests?.length && <Part title="Skill tests"><ul className="space-y-2 text-sm">{application.tests.map((test) => <li key={test._id} className="flex justify-between gap-3 rounded-xl bg-canvas p-3.5"><span className="font-medium text-ink">{test.title}</span><span className={test.passed ? "font-medium text-emerald-700" : "text-ink-soft"}>{testResult(test)}</span></li>)}</ul></Part>}
          <Part title="Cover letter"><p className="text-sm leading-7 whitespace-pre-wrap wrap-break-word text-ink-soft">{application.cover_letter || "None was sent."}</p></Part>
        </TabsContent>
        <TabsContent value="next" className="space-y-7">
          {application.status === "offer" && application.offer && <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900"><p className="font-semibold">Offer {application.canSendOffer ? "expired" : application.offer.status}</p><p className="mt-1">{application.offer.currency} {application.offer.salary?.toLocaleString()}, answer by {new Date(application.offer.expiresAt).toLocaleDateString()}</p></div>}
          {!closed && <Part title="Change the stage">{application.allowedTransitions?.length ? <div className="flex flex-wrap gap-2">{application.allowedTransitions.map((next) => <Button key={next} variant="outline" size="sm" className={next === "rejected" ? "text-destructive" : ""} disabled={saving} onClick={() => void move(next)}>{MOVES[next]}</Button>)}</div>
            : <p className="text-sm text-ink-soft">{application.status === "offer" ? "Wait for the candidate's answer to your offer." : "This application cannot be moved right now."}</p>}</Part>}
          {["under_review", "shortlisted", "interview"].includes(application.status) && <Part title="Plan an interview">
            <div role="group" aria-label="Who picks the time" className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-gray-100 p-1">{([[true, "They choose a time"], [false, "I set the time"]] as const).map(([value, label]) => <button key={label} type="button" aria-pressed={letChoose === value} onClick={() => setLetChoose(value)} className="h-9 cursor-pointer rounded-full px-3 text-sm font-medium text-ink-soft transition-colors aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-xs">{label}</button>)}</div>
            {letChoose ? <OfferTimes applicationId={application._id} /> : <form className="space-y-4" onSubmit={planInterview}><InterviewFields plan={plan} onChange={setPlan} /><Button loading={scheduling}>Plan interview</Button></form>}</Part>}
          {!closed && application.status !== "offer" && <Part title="Send a skill test"><SendTest people={[{ id: application._id, name }]} /></Part>}
          {(application.canSendOffer ?? ["under_review", "shortlisted", "interview"].includes(application.status)) && <Part title={application.status === "offer" ? "Send a new offer" : "Make a job offer"}><form onSubmit={sendOffer} className="grid gap-4 sm:grid-cols-2">
            <Field id="offer-salary" label="Salary"><Input id="offer-salary" type="number" min={0} required value={offer.salary} onChange={(event) => setOffer({ ...offer, salary: event.target.value })} /></Field>
            <Field id="offer-currency" label="Currency"><Input id="offer-currency" className="uppercase" pattern="[A-Z]{3}" maxLength={3} required value={offer.currency} onChange={(event) => setOffer({ ...offer, currency: event.target.value.toUpperCase() })} /></Field>
            <Field id="offer-until" label="Answer by" className="sm:col-span-2"><Input id="offer-until" type="date" required min={new Date().toISOString().slice(0, 10)} value={offer.expiresAt} onChange={(event) => setOffer({ ...offer, expiresAt: event.target.value })} /></Field>
            <Field id="offer-message" label="Message (optional)" className="sm:col-span-2"><Textarea id="offer-message" maxLength={4000} value={offer.message} onChange={(event) => setOffer({ ...offer, message: event.target.value })} /></Field>
            <Button loading={saving} className="sm:col-span-2 sm:justify-self-start">Send offer</Button></form></Part>}
          {closed && <p className="text-sm text-ink-soft">{application.status === "hired" ? "This person is hired. Nothing is left to do here." : "This application is closed."}</p>}
        </TabsContent>
        <TabsContent value="notes" className="space-y-7">
          <Part title="Team notes"><form className="space-y-3" onSubmit={async (event) => { event.preventDefault(); if (await run({ action: "note", text: note }, "Note saved")) setNote(""); }}>
            <Textarea aria-label="New note" maxLength={3000} required value={note} onChange={(event) => setNote(event.target.value)} placeholder="Only your hiring team can read this." /><Button size="sm" loading={saving}>Save note</Button></form>
            {!!application.internalNotes?.length && <ul className="mt-4 space-y-2">{application.internalNotes.map((item, index) => <li key={index} className="rounded-xl bg-canvas p-3.5 text-sm leading-6 whitespace-pre-wrap text-ink">{item.text}<span className="mt-1 block text-xs text-ink-soft">{new Date(item.createdAt).toLocaleDateString()}</span></li>)}</ul>}</Part>
          <Part title="History">{application.stageHistory?.length ? <ol className="space-y-3">{application.stageHistory.map((item, index) => <li key={index} className="flex gap-3 text-sm"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" /><span><span className="font-medium text-ink">{stageOf(item.to).label}</span><span className="ml-2 text-ink-soft">{new Date(item.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>{item.note && <span className="block text-ink-soft">{item.note}</span>}</span></li>)}</ol>
            : <p className="text-sm text-ink-soft">Nothing recorded yet.</p>}</Part>
        </TabsContent>
      </Tabs>
    </div>
  );
}
