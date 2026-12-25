"use client";
import { useState, type FormEvent } from "react";
import { EyeOff, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogBar, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import CompanyPicker, { type PickedCompany } from "@/src/components/common/CompanyPicker";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { useGetMyReviewsQuery, useSaveReviewMutation, type MyReview, type ReviewDraft, type ReviewKind, type ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { DIFFICULTY_LABELS, EXPERIENCE_LABELS, OUTCOME_LABELS, SCORE_LABELS } from "./reviewLabels";
import { StarInput } from "./Stars";

const blank = (kind: ReviewKind): ReviewDraft => kind === "review" ? { kind, role: "", title: "", pros: "", cons: "", recommend: true, employment: "former", scores: {} } :
  { kind, role: "", experience: "neutral", difficulty: 3, outcome: "no_offer", process: "", questions: [] };
const draftOf = ({ kind, role, rating, scores, title, pros, cons, recommend, employment, experience, difficulty, outcome, process, questions }: MyReview): ReviewDraft =>
  kind === "review" ? { kind, role, rating, scores: scores || {}, title, pros, cons, recommend, employment } : { kind, role, experience, difficulty, outcome, process, questions };

/** Writing about a company, in its own window. Without a company, the person looks for one first. */
export default function WriteReview({ company: given, kind: first = "review", onClose }: { company?: PickedCompany; kind?: ReviewKind; onClose: () => void }) {
  const [company, setCompany] = useState(given), [kind, setKind] = useState<ReviewKind>(first), { data: mine } = useGetMyReviewsQuery();
  const existing = mine?.find((row) => row.kind === kind && row.companyId?._id === company?._id);
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="content-start gap-6 sm:max-w-170 sm:p-7"><DialogHeader className="pr-12 text-left"><DialogTitle>{company ? `How was it at ${company.companyName || "this company"}?` : "Write a review"}</DialogTitle><DialogDescription className="sr-only">Your name is not shown.</DialogDescription></DialogHeader>
    {!company ? <CompanyPicker id="review-company" label="Which company?" autoFocus onPick={setCompany} /> : <>
      <Tabs value={kind} onValueChange={(value) => setKind(value as ReviewKind)}><TabsList aria-label="What you want to write about"><TabsTrigger value="review">I worked there</TabsTrigger><TabsTrigger value="interview">I had an interview</TabsTrigger></TabsList></Tabs>
      {mine && <Form key={`${kind}-${existing?._id}`} kind={kind} companyId={company._id} existing={existing} onDone={onClose} />}</>}
  </DialogContent></Dialog>;
}

function Form({ kind, companyId, existing, onDone }: { kind: ReviewKind; companyId: string; existing?: MyReview; onDone: () => void }) {
  const [draft, setDraft] = useState<ReviewDraft>(() => existing ? draftOf(existing) : blank(kind)), [questions, setQuestions] = useState((existing?.questions || []).join("\n"));
  const [save, { isLoading }] = useSaveReviewMutation(), set = (change: Partial<ReviewDraft>) => setDraft((current) => ({ ...current, ...change }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = kind === "interview" ? { ...draft, questions: questions.split("\n").map((line) => line.trim()).filter(Boolean) } : draft;
    try { await save({ id: existing?._id, companyId, draft: body }).unwrap(); toast.success("Thank you. We read it before it is shown."); onDone(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "Your review was not sent. Please try again.")); }
  };
  const role = <Field id="review-role" label={kind === "review" ? "Your job there" : "Job you talked about"}><Input id="review-role" required minLength={2} maxLength={100} value={draft.role} onChange={(event) => set({ role: event.target.value })} /></Field>;
  return <form onSubmit={submit} className="flex flex-col gap-5">
    {existing && <p className="text-note text-ink-soft">You have written about this before. {existing.status === "published" ? "A changed review is read again first, and an answer of the company is taken away." : "Your changes are read again first."}</p>}
    {kind === "review" ? <>
      <StarInput large name="rating" label="Overall" required value={draft.rating} onChange={(rating) => set({ rating })} />
      <Field id="review-title" label="Your review in a few words"><Input id="review-title" required minLength={5} maxLength={120} value={draft.title} onChange={(event) => set({ title: event.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2"><Field id="review-good" label="What was good" hint="At least 20 characters"><Textarea id="review-good" rows={4} required minLength={20} maxLength={2000} value={draft.pros} onChange={(event) => set({ pros: event.target.value })} /></Field>
        <Field id="review-better" label="What could be better" hint="At least 20 characters"><Textarea id="review-better" rows={4} required minLength={20} maxLength={2000} value={draft.cons} onChange={(event) => set({ cons: event.target.value })} /></Field>
        {role}<Field id="review-when" label="When"><NativeSelect id="review-when" value={draft.employment} onChange={(event) => set({ employment: event.target.value as "current" | "former" })}><option value="former">I worked there before</option><option value="current">I work there now</option></NativeSelect></Field></div>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-3">{(Object.keys(SCORE_LABELS) as ScoreName[]).map((name) => <StarInput key={name} name={name} label={SCORE_LABELS[name]} value={draft.scores?.[name]} onChange={(value) => set({ scores: { ...draft.scores, [name]: value } })} />)}</div>
      <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><Checkbox checked={!!draft.recommend} onCheckedChange={(checked) => set({ recommend: checked === true })} />I would recommend working there</label>
    </> : <>
      <div className="grid gap-4 sm:grid-cols-2">{role}
        <Field id="review-feel" label="How it felt"><NativeSelect id="review-feel" value={draft.experience} onChange={(event) => set({ experience: event.target.value as ReviewDraft["experience"] })}>{Object.entries(EXPERIENCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
        <Field id="review-hard" label="How hard it was"><NativeSelect id="review-hard" value={draft.difficulty} onChange={(event) => set({ difficulty: Number(event.target.value) })}>{DIFFICULTY_LABELS.map((label, index) => <option key={label} value={index + 1}>{label}</option>)}</NativeSelect></Field>
        <Field id="review-end" label="How it ended"><NativeSelect id="review-end" value={draft.outcome} onChange={(event) => set({ outcome: event.target.value as ReviewDraft["outcome"] })}>{Object.entries(OUTCOME_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field></div>
      <Field id="review-process" label="What happened" hint="At least 30 characters"><Textarea id="review-process" rows={4} required minLength={30} maxLength={3000} placeholder="The steps, how long it took and how you were treated" value={draft.process} onChange={(event) => set({ process: event.target.value })} /></Field>
      <Field id="review-questions" label="Questions you were asked" hint="One per line. You can leave this empty."><Textarea id="review-questions" rows={3} value={questions} onChange={(event) => setQuestions(event.target.value)} /></Field>
    </>}
    <p className="flex items-start gap-2.5 rounded-xl bg-brand-100 px-4 py-3.5 text-sm leading-normal font-medium text-brand-700"><EyeOff aria-hidden="true" className="size-4.75 shrink-0" />Your name is not shown. Please leave out the names of other people. We read every review first.</p>
    <DialogBar><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button loading={isLoading}>{!isLoading && <Send />}Send review</Button></DialogBar>
  </form>;
}
