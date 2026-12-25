"use client";
import { useId, useState } from "react";
import { ArrowDown, ArrowUp, CircleCheck, Pencil, Plus, TextCursorInput, Trash2 } from "lucide-react";
import FieldError from "@/src/components/feedback/FieldError";
import { Facts, Panel, Rows } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { newQuestion, QUESTION_TYPES, type QuestionType, type ScreeningQuestion } from "@/src/lib/screening";

const numeric = (value: string) => value === "" ? undefined : Math.max(0, Number(value));
const MAX = 10;
const isMustHave = ({ knockout }: ScreeningQuestion) => !!(knockout?.accept?.length || knockout?.min !== undefined || knockout?.max !== undefined);
const goodAnswer = ({ knockout, type }: ScreeningQuestion) => {
  const { accept, min, max } = knockout || {};
  if (accept?.length) return accept.map((value) => type === "yes_no" ? value : `"${value}"`).join(" or ");
  return min !== undefined && max !== undefined ? `${min} to ${max}` : min !== undefined ? `at least ${min}` : max !== undefined ? `at most ${max}` : "any answer";
};

function Editor({ row, first, last, onChange, onMove, onDone }: { row: ScreeningQuestion; first: boolean; last: boolean; onChange: (change: Partial<ScreeningQuestion>) => void; onMove: (by: number) => void; onDone: () => void }) {
  const id = useId(), options = [...new Set(row.options.map((option) => option.trim()).filter(Boolean))];
  return <div className="flex w-full flex-col gap-4">
    <Field id={`${id}-text`} label="Question"><Input id={`${id}-text`} maxLength={300} value={row.question} placeholder="How many years have you worked with React?" onChange={(event) => onChange({ question: event.target.value })} /></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${id}-type`} label="Answer"><NativeSelect id={`${id}-type`} value={row.type} onChange={(event) => onChange({ type: event.target.value as QuestionType, knockout: undefined })}>{Object.entries(QUESTION_TYPES).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</NativeSelect></Field>
      {row.type === "yes_no" && <Field id={`${id}-good`} label="Good answer"><NativeSelect id={`${id}-good`} value={row.knockout?.accept?.[0] || ""} onChange={(event) => onChange({ knockout: event.target.value ? { accept: [event.target.value] } : undefined })}><option value="">Any answer</option><option value="yes">Yes</option><option value="no">No</option></NativeSelect></Field>}
      {row.type === "number" && <div className="grid grid-cols-2 gap-3">{(["min", "max"] as const).map((limit) => <Field key={limit} id={`${id}-${limit}`} label={limit === "min" ? "At least" : "At most"}><Input id={`${id}-${limit}`} type="number" min={0} step="any" placeholder="Any" value={row.knockout?.[limit] ?? ""} onChange={(event) => onChange({ knockout: { ...row.knockout, [limit]: numeric(event.target.value) } })} /></Field>)}</div>}
    </div>
    {row.type === "choice" && <><Field id={`${id}-options`} label="Choices" hint="One line for each"><Textarea id={`${id}-options`} rows={3} value={row.options.join("\n")} placeholder={"Day shift\nNight shift"} onChange={(event) => onChange({ options: event.target.value.split("\n") })} /></Field>
      {options.length > 1 && <fieldset><legend className="pb-2 text-sm font-bold text-ink">Good answers</legend><div className="flex flex-wrap gap-x-6 gap-y-1">{options.map((option) => <label key={option} className="flex min-h-8 cursor-pointer items-start gap-2.5 py-1 text-field leading-normal font-medium text-ink"><Checkbox className="mt-0.5" checked={!!row.knockout?.accept?.includes(option)} onCheckedChange={(on) => {
        const accept = (row.knockout?.accept || []).filter((item) => item !== option && options.includes(item));
        if (on === true) accept.push(option);
        onChange({ knockout: accept.length ? { accept } : undefined });
      }} />{option}</label>)}</div><p className="text-note text-ink-soft">Choose none when any answer is fine.</p></fieldset>}</>}
    <div className="flex flex-wrap gap-2"><Button type="button" onClick={onDone} disabled={!row.question.trim()}>Done</Button>
      {!first && <Button type="button" variant="outline" onClick={() => onMove(-1)}><ArrowUp />Move up</Button>}{!last && <Button type="button" variant="outline" onClick={() => onMove(1)}><ArrowDown />Move down</Button>}</div>
  </div>;
}

/** The questions people answer when they apply. One is open for changes at a time. */
export default function ScreeningQuestionsEditor({ value, onChange, error }: { value: ScreeningQuestion[]; onChange: (next: ScreeningQuestion[]) => void; error?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const update = (index: number, change: Partial<ScreeningQuestion>) => onChange(value.map((row, at) => at === index ? { ...row, ...change } : row));
  const move = (index: number, by: number) => { const next = [...value]; [next[index], next[index + by]] = [next[index + by], next[index]]; onChange(next); setOpen(index + by); };
  const add = () => { onChange([...value, newQuestion()]); setOpen(value.length); };
  return <Panel title="Questions for applicants" note={`Ask only what you need before the first talk. Up to ${MAX}.`} action={<Button variant="outline" type="button" disabled={value.length >= MAX} onClick={add}><Plus />Add a question</Button>}>
    <FieldError id="screeningQuestions" message={error} />
    {value.length ? <Rows>{value.map((row, index) => { const mustHave = isMustHave(row); return <li key={row._id || index} className="flex flex-wrap items-center gap-x-4.5 gap-y-3">
      {open === index || !row.question.trim() ? <Editor row={row} first={!index} last={index === value.length - 1} onChange={(change) => update(index, change)} onMove={(by) => move(index, by)} onDone={() => setOpen(null)} />
        : <div className="min-w-0 flex-[1_1_300px] space-y-1.5"><h3 className="text-base leading-snug font-bold wrap-break-word text-ink">{row.question}</h3><Facts items={[[TextCursorInput, QUESTION_TYPES[row.type]], [CircleCheck, `Good answer: ${goodAnswer(row)}`]]} /></div>}
      <div className="flex flex-wrap items-center gap-2"><label className="mr-2 flex cursor-pointer items-center gap-2.5 text-field font-medium text-ink" title={mustHave ? "Always needed when there is a good answer" : undefined}><Checkbox checked={row.required || mustHave} disabled={mustHave} onCheckedChange={(on) => update(index, { required: on === true })} />Needed</label>
        {open !== index && !!row.question.trim() && <Button type="button" variant="outline" size="icon" aria-label={`Change question ${index + 1}`} onClick={() => setOpen(index)}><Pencil /></Button>}
        <Button type="button" variant="outline" size="icon" aria-label={`Delete question ${index + 1}`} onClick={() => { onChange(value.filter((_, at) => at !== index)); setOpen(null); }}><Trash2 /></Button></div></li>; })}</Rows>
      : <p className="text-field text-ink-soft">No questions yet. People can apply with their letter and resume alone.</p>}</Panel>;
}
