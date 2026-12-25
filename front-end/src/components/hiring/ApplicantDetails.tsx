"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, CalendarPlus, Check, ClipboardCheck, FileText, Mail, MapPin, MessageSquare, Minus, Phone, Star } from "lucide-react";
import { toast } from "sonner";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import StageLine from "@/src/components/common/StageLine";
import Timeline from "@/src/components/common/Timeline";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Pairs, Panel, Rows, Tags } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { PLACES, useMoveApplicant } from "@/src/hooks/useMoveApplicant";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { amount, CONTRACT_WORDS, PAID_FOR, storyStep, trialText } from "@/src/lib/applicationStory";
import { clockTime, dayMonth, fullDay, pastDay, shortPast } from "@/src/lib/dates";
import { PART_LABELS, type Match, type MatchPart } from "@/src/lib/match";
import { workDate } from "@/src/lib/profileWords";
import { answerText } from "@/src/lib/screening";
import { counted } from "@/src/lib/stages";
import { talkText } from "@/src/lib/talks";
import { useCreateConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useGetApplicantQuery, type ApplicantPage } from "@/src/redux/features/hiring/hiringApi";
import ApplicantWindow, { type ApplicantStep } from "./ApplicantWindow";
import { ADVICE } from "./InterviewScorecard";
import SendMany from "./SendMany";

const tab = "h-11.5 rounded-none border-0 border-b-3 border-transparent bg-transparent px-0 text-field font-bold text-ink-soft hover:text-ink data-[state=active]:border-brand data-[state=active]:bg-transparent data-[state=active]:text-ink";
const heading = "text-prose font-bold text-ink", quiet = "text-field text-ink-soft";
const FITS: Partial<Record<MatchPart, [string, string, string]>> = { experience: ["The level fits", "The level fits in part", "Another level"], location: ["The place fits", "The place fits in part", "Another place"], salary: ["Hopes for pay inside your range", "Hopes for a little more pay", "Hopes for more pay"] };
const testText = (test: NonNullable<ApplicantPage["tests"]>[number]) => test.status === "submitted" ? test.passed ? `Passed your test, ${test.score}%` : `Not passed, ${test.score}%` : test.status === "active" ? "Taking it now" : test.status === "invited" ? "Sent, not done yet" : "Not done in time";

function Fit({ match }: { match: Match }) {
  const skills = match.matchedSkills.length + match.missingSkills.length;
  const lines: Array<[boolean, string]> = [...(skills ? [[!match.missingSkills.length, `${match.matchedSkills.length} of ${counted(skills, "skill")}`] as [boolean, string]] : []),
    ...(Object.keys(PART_LABELS) as MatchPart[]).flatMap((part): Array<[boolean, string]> => { const value = match.parts[part], words = FITS[part]; return value === undefined || !words ? [] : [[value >= 80, words[value >= 80 ? 0 : value >= 40 ? 1 : 2]]]; })];
  return <Panel title="Fit for this job" action={<span className="text-part leading-none font-bold tracking-[-.02em] text-brand-700">{match.score}%</span>}><ul className="flex flex-col gap-2.5 text-field leading-normal text-ink">{lines.map(([good, text]) => <li key={text} className="flex gap-2.5">{good ? <Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-brand" /> : <Minus aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-ink-soft" />}{text}</li>)}</ul>
    {match.missingSkills.length > 0 && <p className="text-note text-ink-soft">Not on the profile: {match.missingSkills.join(", ")}</p>}</Panel>;
}
const NoteItem = ({ note }: { note: ApplicantPage["internalNotes"][number] }) => <li className="space-y-0.5"><p className="flex flex-wrap justify-between gap-x-3 text-sm font-bold text-ink">{note.by}<span className="text-note font-medium text-ink-soft">{shortPast(note.createdAt)}</span></p><p className="text-sm leading-relaxed whitespace-pre-wrap wrap-break-word text-ink-soft">{note.text}</p></li>;
function OfferBox({ person, onChange }: { person: ApplicantPage; onChange: () => void }) {
  const { offer } = person;
  if (!offer?.sentAt) return null;
  const state = person.canChangeOffer ? `Answer before ${fullDay(offer.expiresAt)}` : offer.status === "accepted" ? "Accepted" : offer.status === "declined" ? "Declined" : "Ended without an answer";
  return <Panel title="Your offer" note={state} action={person.canChangeOffer || person.canSendOffer ? <Button variant="outline" onClick={onChange}>{person.canChangeOffer ? "Change" : "Offer again"}</Button> : undefined}>
    <Pairs items={[["Pay", `${amount(offer.salary, offer.currency)}${offer.period ? ` ${PAID_FOR[offer.period]}` : ""}`], ["Start", offer.startDate && dayMonth(offer.startDate, "UTC")], ["Contract", offer.contract && CONTRACT_WORDS[offer.contract]], ["Trial time", offer.contract && trialText(offer.trialMonths)], ["Sent", pastDay(offer.sentAt)], ["Letter", offer.letter && <SecureAssetLink reference={`asset:${offer.letter.assetId}`} className="cursor-pointer text-brand-700 hover:underline">Open</SecureAssetLink>]]} />
    {offer.terms && <p className="text-sm whitespace-pre-wrap text-ink-soft">{offer.terms}</p>}</Panel>;
}

export default function ApplicantDetailsPage({ id }: { id: string }) { return <RecruiterLayout><Applicant id={id} /></RecruiterLayout>; }
function Applicant({ id }: { id: string }) {
  const { data: person, error, isError, refetch } = useGetApplicantQuery(id, { refetchOnMountOrArgChange: true }), router = useRouter(), { targets, move, run, busy } = useMoveApplicant(person);
  const [step, setStep] = useState<ApplicantStep | null>(null), [testing, setTesting] = useState(false), [note, setNote] = useState(""), [create, { isLoading: opening }] = useCreateConversationMutation(), read = useRef(false), status = person?.status;
  // Opening an application is reading it: both sides then see "Read".
  useEffect(() => { if (status === "applied" && !read.current) { read.current = true; void run({ action: "stage", status: "under_review" }); } }, [status, run]);
  const failed = isError ? (error as { status?: unknown }).status : undefined;
  if (failed === 404 || failed === 400) return <EmptyState title="This application is not here" description="The person may have taken it back, or it belongs to another company." actionLabel="All applicants" actionHref="/recruiter/applicants" />;
  if (failed) return <ErrorState title="This application could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} />;
  if (!person) return <DashboardLoading />;
  const name = person.applicant?.name || "Candidate", closed = person.status === "rejected", { profile } = person, story = storyStep({ ...person, stageHistory: person.stageHistory }), notes = [...person.internalNotes].reverse();
  const message = async () => {
    try { const chat = person.conversationId || (await create({ participants: person.applicant._id }).unwrap())._id; router.push(`/recruiter/messages?conversation=${chat}`); }
    catch (cause: unknown) { toast.error(apiErrorMessage(cause, "The chat could not be opened")); }
  };
  const choose = (stage: string) => { if (stage === "offer") setStep("offer"); else if (stage === "rejected") setStep("reject"); else void move(stage); };
  const list = (rows: ReactNode[], empty: string) => rows.length ? <Rows>{rows}</Rows> : <p className={quiet}>{empty}</p>;
  return <div className="flex flex-col gap-6">
    <PageHeader title={name} action={<>{targets.includes("rejected") && <Button variant="danger" onClick={() => setStep("reject")}>Not selected</Button>}<Button variant="outline" loading={opening} onClick={() => void message()}>{!opening && <MessageSquare />}Message</Button>
      {["applied", "under_review", "shortlisted", "interview"].includes(person.status) && <Button onClick={() => setStep("plan")}><CalendarPlus />Plan an interview</Button>}</>}>Applied {pastDay(person.createdAt)} for {person.job_id?.title}{person.referredBy && `, sent by ${person.referredBy}`}</PageHeader>
    <Panel as="div" className="sm:p-6.5"><div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4"><div className="min-w-0 flex-[1_1_480px]"><StageLine at={story.at} stopped={closed} /></div>
      <NativeSelect aria-label="Move to" className="w-auto" disabled={busy || !targets.filter((stage) => stage !== "rejected").length} value={person.status} onChange={(event) => choose(event.target.value)}><option value={person.status}>{PLACES[person.status]}</option>{targets.filter((stage) => stage !== "rejected" && stage !== person.status).map((stage) => <option key={stage} value={stage}>{closed && stage === "under_review" ? "Bring back" : PLACES[stage]}</option>)}</NativeSelect></div></Panel>
    {closed && <Notice tone="warning">{person.offer?.status === "declined" ? `${name} said no to your offer.` : `Not selected.${person.rejection_note ? ` Reason for your team: ${person.rejection_note}.` : ""}`}{person.employer_message && " Your message was sent."}</Notice>}
    <Columns className="lg:grid-cols-[minmax(0,1fr)_320px]" main={<>
      <Panel as="div"><Tabs defaultValue="application" className="gap-5"><TabsList className="gap-x-7 gap-y-0 border-b border-line"><TabsTrigger value="application" className={tab}>Application</TabsTrigger><TabsTrigger value="notes" className={tab}>Notes ({notes.length})</TabsTrigger><TabsTrigger value="ratings" className={tab}>Ratings ({person.ratings.length})</TabsTrigger><TabsTrigger value="history" className={tab}>History</TabsTrigger></TabsList>
        <TabsContent value="application" className="flex flex-col gap-5">
          <Facts className="gap-x-10" items={[[Mail, person.applicant?.email && <a href={`mailto:${person.applicant.email}`} className="wrap-anywhere hover:text-brand">{person.applicant.email}</a>], [Phone, person.phone && <a href={`tel:${person.phone}`} className="hover:text-brand">{person.phone}</a>], [MapPin, profile?.userLocation]]} />
          {!!person.screeningAnswers?.length && <section className="flex flex-col gap-1.5"><h3 className={heading}>Answers</h3><Rows className="*:py-3.5">{person.screeningAnswers.map((row) => <li key={row.questionId} className="flex items-start gap-4"><div className="min-w-0 flex-1"><p className="text-note text-ink-soft">{row.question}</p><p className="text-base leading-relaxed font-medium whitespace-pre-wrap wrap-break-word text-ink">{answerText(row)}</p></div>{row.passed !== undefined && <Badge variant={row.passed ? "success" : "warning"}>{row.passed && <Check />}{row.passed ? "Fits" : "Does not fit"}</Badge>}</li>)}</Rows></section>}
          <section className="flex flex-col gap-2"><h3 className={heading}>Letter</h3><p className={`text-field leading-relaxed whitespace-pre-wrap wrap-break-word ${person.cover_letter ? "text-ink" : "text-ink-soft"}`}>{person.cover_letter || "No letter was sent."}</p></section>
          {person.resume_url && <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><FileText aria-hidden="true" strokeWidth={1.8} className="size-6 shrink-0 text-brand" /><div className="min-w-0"><p className="text-sm font-bold wrap-anywhere text-ink">{person.resumeName || "Resume"}</p>{person.resumeSize && <p className="text-note text-ink-soft">{Math.max(1, Math.round(person.resumeSize / 1000)).toLocaleString("en-US")} KB</p>}</div></div><SecureAssetLink reference={person.resume_url} className={buttonVariants({ variant: "outline" })}>Open resume</SecureAssetLink></div>}
        </TabsContent>
        <TabsContent value="notes">{list(notes.map((row, index) => <NoteItem key={index} note={row} />), "Nobody has written a note yet.")}</TabsContent>
        <TabsContent value="ratings">{list(person.ratings.map((row) => <li key={row._id} className="flex flex-col gap-2"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-field font-bold text-ink">{row.by}</p><p className="text-note text-ink-soft">{talkText(row)}, held {pastDay(row.startAt || row.date)}</p></div><span className="flex items-center gap-2"><span className="flex items-center gap-1 text-field font-bold text-ink"><Star aria-hidden="true" className="size-4 fill-current text-brand" />{row.overall} of 5</span><Badge variant={row.recommendation.endsWith("yes") ? "success" : row.recommendation.endsWith("no") ? "warning" : "secondary"}>{ADVICE[row.recommendation]}</Badge></span></div>
          {!!row.criteria?.length && <p className="text-note text-ink-soft">{row.criteria.map(({ label, score }) => `${label}: ${score}`).join(", ")}</p>}{row.feedback && <p className="text-field leading-relaxed whitespace-pre-wrap wrap-break-word text-ink">{row.feedback}</p>}</li>), "No ratings yet. Whoever holds the interview gives one.")}</TabsContent>
        <TabsContent value="history"><Timeline items={[...person.stageHistory.filter((row) => row.to !== "applied" || row.from).map((row) => ({ title: row.to === "withdrawn" ? "Took the application back" : row.to === "applied" ? "Applied again" : row.to === "offer" ? row.note ? "The offer was changed" : "Offer sent" : row.to === "hired" ? "Hired" : `Moved to ${PLACES[row.to] || row.to}`, text: row.by && `By ${row.by}`, when: `${dayMonth(row.at)}, ${clockTime(row.at)}`, at: row.at })).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), { title: "Applied", when: `${dayMonth(person.createdAt)}, ${clockTime(person.createdAt)}` }]} /></TabsContent></Tabs></Panel>
      {!!profile?.workExperiences?.length && <Panel title="Work experience"><Timeline items={profile.workExperiences.map((work) => ({ title: [work.position, work.companyName].filter(Boolean).join(", "), when: `${workDate(work.durationFrom)} to ${workDate(work.durationTo)}`, text: work.responsibilities?.some(Boolean) && <span className="whitespace-pre-line">{work.responsibilities.filter(Boolean).join("\n")}</span> }))} /></Panel>}</>}
      side={<><OfferBox person={person} onChange={() => setStep("offer")} />{person.match && <Fit match={person.match} />}
        <Panel title="Skills and badges">{profile?.skills?.length ? <Tags variant="brand" items={profile.skills} label="Skills" /> : <p className="text-sm text-ink-soft">{profile ? "No skills on the profile yet." : "This person keeps their profile private."}</p>}
          {[...(profile?.badges || []).map((badge) => ({ title: badge.skill, note: "Passed on JobHub", good: true })), ...(person.tests || []).map((test) => ({ title: test.title, note: testText(test), good: !!test.passed }))].map((row, index) => <div key={index} className="flex items-center gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-full ${row.good ? "bg-brand-100 text-brand" : "bg-gray-100 text-ink-soft"}`}>{row.good ? <BadgeCheck aria-hidden="true" className="size-5.5" strokeWidth={1.8} /> : <ClipboardCheck aria-hidden="true" className="size-5" strokeWidth={1.8} />}</span><div className="min-w-0"><p className="text-sm font-bold wrap-break-word text-ink">{row.title}</p><p className="text-note text-ink-soft">{row.note}</p></div></div>)}
          {!closed && !["offer", "hired"].includes(person.status) && <Button variant="outline" className="w-full" onClick={() => setTesting(true)}><ClipboardCheck />Send a test</Button>}</Panel>
        <Panel title="Team notes">{notes.length > 0 && <ul className="flex flex-col gap-3.5">{notes.slice(0, 2).map((row, index) => <NoteItem key={index} note={row} />)}</ul>}<form className="flex flex-col items-start gap-4" onSubmit={async (event: FormEvent) => { event.preventDefault(); if (await run({ action: "note", text: note.trim() }, "Note saved")) setNote(""); }}><Field id="note" label="Add a note" hint="Only your team sees notes" className="w-full"><Textarea id="note" rows={3} required maxLength={3000} value={note} onChange={(event) => setNote(event.target.value)} /></Field><Button variant="outline" className="w-full" disabled={busy || !note.trim()}>Save note</Button></form></Panel></>} />
    {step && <ApplicantWindow step={step} id={id} onClose={() => setStep(null)} />}{testing && <SendMany what="test" person={{ id, name }} onClose={() => setTesting(false)} />}
    <Link href="/recruiter/applicants" className="sr-only focus:not-sr-only">Back to all applicants</Link>
  </div>;
}
