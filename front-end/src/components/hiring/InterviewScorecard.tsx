"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useSaveInterviewScorecardMutation } from "@/src/redux/features/interviews/interviewsApi";

export const ADVICE = { strong_yes: "Definitely hire", yes: "Hire", no: "Do not hire", strong_no: "Definitely not" } as const;
export interface Scorecard { overall: number; recommendation: keyof typeof ADVICE; feedback?: string }

/** The interviewer's own view of one interview. Only the hiring team can read it. */
export default function InterviewScorecard({ interviewId, name, saved, onClose }: { interviewId: string; name: string; saved?: Scorecard; onClose: () => void }) {
  const [save, { isLoading }] = useSaveInterviewScorecardMutation();
  const [card, setCard] = useState<Scorecard>({ overall: saved?.overall || 3, recommendation: saved?.recommendation || "yes", feedback: saved?.feedback || "" });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try { await save({ interviewId, overall: card.overall, recommendation: card.recommendation, criteria: [], feedback: card.feedback || "" }).unwrap(); toast.success("Rating saved"); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The rating could not be saved")); }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent>
      <form onSubmit={submit} className="space-y-5"><DialogHeader className="text-left"><DialogTitle>Rate the interview with {name}</DialogTitle><DialogDescription>Only your hiring team can read this.</DialogDescription></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="score-overall" label="Overall"><NativeSelect id="score-overall" value={card.overall} onChange={(event) => setCard({ ...card, overall: Number(event.target.value) })}>{["Very weak", "Weak", "Good", "Strong", "Excellent"].map((label, index) => <option key={label} value={index + 1}>{index + 1}, {label.toLowerCase()}</option>)}</NativeSelect></Field>
          <Field id="score-advice" label="Your advice"><NativeSelect id="score-advice" value={card.recommendation} onChange={(event) => setCard({ ...card, recommendation: event.target.value as Scorecard["recommendation"] })}>{Object.entries(ADVICE).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field></div>
        <Field id="score-text" label="What you saw" hint="Write about the work only."><Textarea id="score-text" rows={5} maxLength={3000} value={card.feedback} onChange={(event) => setCard({ ...card, feedback: event.target.value })} /></Field>
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button loading={isLoading}>Save rating</Button></DialogFooter></form>
    </DialogContent></Dialog>
  );
}
