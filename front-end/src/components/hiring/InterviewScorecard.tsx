"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useSaveInterviewScorecardMutation } from "@/src/redux/features/interviews/interviewsApi";

export const ADVICE: Record<string, string> = { strong_yes: "Go on", yes: "Go on", unsure: "Not sure", no: "Stop here", strong_no: "Stop here" };
export const PARTS = ["Knows the work", "Explains clearly", "Works with others"];
export interface Scorecard { overall: number; recommendation: string; feedback?: string; criteria?: Array<{ label: string; score: number }> }

/** The interviewer's own view of one interview. Only the hiring team can read it. */
export default function InterviewScorecard({ interviewId, name, about, saved, onOffer, onClose }: { interviewId: string; name: string; about?: string; saved?: Scorecard; onOffer?: () => void; onClose: () => void }) {
  const [save, { isLoading }] = useSaveInterviewScorecardMutation(), [scores, setScores] = useState<Record<string, number>>(Object.fromEntries((saved?.criteria || []).map((row) => [row.label, row.score])));
  const [feedback, setFeedback] = useState(saved?.feedback || ""), [next, setNext] = useState(saved ? ({ strong_yes: "yes", strong_no: "no" }[saved.recommendation] || saved.recommendation) : "");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const offer = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "offer";
    if (PARTS.some((part) => !scores[part]) || !next) { toast.error("Choose a number for each line, and what comes next."); return; }
    const criteria = PARTS.map((label) => ({ label, score: scores[label] })), overall = Math.round(criteria.reduce((sum, row) => sum + row.score, 0) / criteria.length);
    try { await save({ interviewId, overall, recommendation: next as "yes", criteria, feedback: feedback.trim() }).unwrap(); toast.success("Rating saved"); onClose(); if (offer) onOffer?.(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The rating was not saved")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="content-start sm:max-w-160 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5">
    <DialogTitle className="pr-12">Rate your talk with {name}</DialogTitle><DialogDescription className="text-ink-soft">{about}{about && ". "}Your team sees this after you save.</DialogDescription>
    {PARTS.map((part) => <fieldset key={part} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><legend className="contents"><span className="text-field font-bold text-ink">{part}</span></legend><div className="flex gap-1.5">{[1, 2, 3, 4, 5].map((score) =>
      <label key={score} className="grid size-11 cursor-pointer place-items-center rounded-lg border border-line-strong bg-white text-field font-bold text-ink transition-colors hover:border-gray-400 has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"><input type="radio" name={part} value={score} checked={scores[part] === score} onChange={() => setScores({ ...scores, [part]: score })} aria-label={`${part}: ${score} of 5`} className="sr-only" />{score}</label>)}</div></fieldset>)}
    <Field id="rate-text" label="What did you learn?" hint="Write about the work only."><Textarea id="rate-text" rows={4} maxLength={3000} value={feedback} onChange={(event) => setFeedback(event.target.value)} /></Field>
    <fieldset><legend className="pb-2 text-sm font-bold text-ink">What next?</legend><div className="flex flex-wrap gap-x-5 gap-y-1">{([["yes", "Go on"], ["unsure", "Not sure"], ["no", "Stop here"]]).map(([value, label]) => <label key={value} className="flex min-h-8 cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><input type="radio" name="next" value={value} checked={next === value} onChange={() => setNext(value)} className="size-4.75 accent-brand" />{label}</label>)}</div></fieldset>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><span className="flex flex-wrap gap-2">{onOffer && <Button variant="outline" value="offer" disabled={isLoading}>Save and make an offer</Button>}<Button loading={isLoading}>Save rating</Button></span></DialogBar></form></DialogContent></Dialog>;
}
