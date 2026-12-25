"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { useSaveReviewMutation, type MyReview, type ReviewDraft, type ReviewKind, type ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { DIFFICULTY_LABELS, EXPERIENCE_LABELS, OUTCOME_LABELS, SCORE_LABELS } from "./reviewLabels";
import { StarInput } from "./Stars";

const blank = (kind: ReviewKind): ReviewDraft => kind === "review" ? { kind, role: "", title: "", pros: "", cons: "", recommend: true, employment: "former", scores: {} } :
  { kind, role: "", experience: "neutral", difficulty: 3, outcome: "no_offer", process: "", questions: [] };
const draftOf = ({ kind, role, rating, scores, title, pros, cons, recommend, employment, experience, difficulty, outcome, process, questions }: MyReview): ReviewDraft =>
  kind === "review" ? { kind, role, rating, scores: scores || {}, title, pros, cons, recommend, employment } : { kind, role, experience, difficulty, outcome, process, questions };

export default function ReviewForm({ kind, companyId, companyName, existing, onDone }: { kind: ReviewKind; companyId: string; companyName: string; existing?: MyReview; onDone: () => void }) {
  const [draft, setDraft] = useState<ReviewDraft>(() => existing ? draftOf(existing) : blank(kind));
  const [questions, setQuestions] = useState((existing?.questions || []).join("\n"));
  const [save, { isLoading }] = useSaveReviewMutation();
  const set = (change: Partial<ReviewDraft>) => setDraft((current) => ({ ...current, ...change }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = kind === "interview" ? { ...draft, questions: questions.split("\n").map((line) => line.trim()).filter(Boolean) } : draft;
    try { await save({ id: existing?._id, companyId, draft: body }).unwrap(); toast.success("Thank you. We check it before it is shown."); onDone(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "Your review could not be saved")); }
  };
  return <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-canvas p-5">
    <div><h3 className={ui.h2}>{existing ? "Edit" : kind === "review" ? "Review" : "Share your interview at"} {existing ? (kind === "review" ? "your review" : "your interview experience") : companyName}</h3>
      <p className="mt-1 text-sm text-ink-soft">Your name is never shown to the company or to visitors. Please do not name private people or share confidential information.</p></div>
    {kind === "review" ? <>
      <StarInput name="rating" label="Overall rating" required value={draft.rating} onChange={(rating) => set({ rating })} />
      <div className="grid gap-4 sm:grid-cols-2"><label className={ui.label}>Job title<Input className="mt-1.5" required minLength={2} maxLength={100} value={draft.role} onChange={(event) => set({ role: event.target.value })} /></label>
        <label className={ui.label}>You are<NativeSelect className="mt-1.5" value={draft.employment} onChange={(event) => set({ employment: event.target.value as "current" | "former" })}>
          <option value="former">A former employee</option><option value="current">A current employee</option></NativeSelect></label></div>
      <label className={ui.label}>Headline<Input className="mt-1.5" required minLength={5} maxLength={120} value={draft.title} onChange={(event) => set({ title: event.target.value })} /></label>
      <label className={ui.label}>Pros<Textarea className="mt-1.5" rows={3} required minLength={20} maxLength={2000} value={draft.pros} onChange={(event) => set({ pros: event.target.value })} /></label>
      <label className={ui.label}>Cons<Textarea className="mt-1.5" rows={3} required minLength={20} maxLength={2000} value={draft.cons} onChange={(event) => set({ cons: event.target.value })} /></label>
      <div className="grid gap-4 sm:grid-cols-2">{(Object.keys(SCORE_LABELS) as ScoreName[]).map((name) => <StarInput key={name} name={name} label={SCORE_LABELS[name]} value={draft.scores?.[name]}
        onChange={(value) => set({ scores: { ...draft.scores, [name]: value } })} />)}</div>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="size-4" checked={draft.recommend} onChange={(event) => set({ recommend: event.target.checked })} />I would recommend working here</label>
    </> : <>
      <div className="grid gap-4 sm:grid-cols-2"><label className={ui.label}>Role you interviewed for<Input className="mt-1.5" required minLength={2} maxLength={100} value={draft.role} onChange={(event) => set({ role: event.target.value })} /></label>
        <label className={ui.label}>Your experience<NativeSelect className="mt-1.5" value={draft.experience} onChange={(event) => set({ experience: event.target.value as ReviewDraft["experience"] })}>
          {Object.entries(EXPERIENCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></label>
        <label className={ui.label}>Difficulty<NativeSelect className="mt-1.5" value={draft.difficulty} onChange={(event) => set({ difficulty: Number(event.target.value) })}>
          {DIFFICULTY_LABELS.map((label, index) => <option key={label} value={index + 1}>{label}</option>)}</NativeSelect></label>
        <label className={ui.label}>Outcome<NativeSelect className="mt-1.5" value={draft.outcome} onChange={(event) => set({ outcome: event.target.value as ReviewDraft["outcome"] })}>
          {Object.entries(OUTCOME_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></label></div>
      <label className={ui.label}>How did it go?<Textarea className="mt-1.5" rows={4} required minLength={30} maxLength={3000} placeholder="The steps, who you met and how long it took" value={draft.process} onChange={(event) => set({ process: event.target.value })} /></label>
      <label className={ui.label}>Questions you were asked <span className="font-normal text-ink-soft">(optional, one per line)</span><Textarea rows={3} value={questions} onChange={(event) => setQuestions(event.target.value)} /></label>
    </>}
    <div className="flex gap-2"><Button disabled={isLoading}>{isLoading ? "Sending…" : "Send for approval"}</Button><Button variant="outline" type="button" onClick={onDone}>Cancel</Button></div>
  </form>;
}
