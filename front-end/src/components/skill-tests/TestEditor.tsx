"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { useSaveTestMutation, type SkillTestInput, type TestQuestionInput } from "@/src/redux/features/skillTests/skillTestsApi";

const blank = (): TestQuestionInput => ({ text: "", options: ["", ""], correct: 0 });
type Row = TestQuestionInput & { key: number };
let nextKey = 0;
const keyed = (row: TestQuestionInput): Row => ({ text: row.text, options: [...row.options], correct: row.correct, key: nextKey++ });
export default function TestEditor({ id, initial, onClose }: { id?: string; initial?: SkillTestInput; onClose: () => void }) {
  const [form, setForm] = useState({ title: initial?.title || "", skill: initial?.skill || "", description: initial?.description || "", timeLimitMinutes: String(initial?.timeLimitMinutes ?? 20), passPercent: String(initial?.passPercent ?? 70), questionsPerAttempt: String(initial?.questionsPerAttempt || "") });
  const [questions, setQuestions] = useState<Row[]>(() => (initial?.questions || [blank(), blank(), blank()]).map(keyed));
  const [save, { isLoading }] = useSaveTestMutation();
  const change = (key: number, next: Partial<TestQuestionInput>) => setQuestions((rows) => rows.map((row) => row.key === key ? { ...row, ...next } : row));
  const field = (name: keyof typeof form) => ({ value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body: SkillTestInput = { title: form.title.trim(), skill: form.skill.trim(), ...(form.description.trim() ? { description: form.description.trim() } : {}), timeLimitMinutes: Number(form.timeLimitMinutes), passPercent: Number(form.passPercent),
      ...(form.questionsPerAttempt ? { questionsPerAttempt: Number(form.questionsPerAttempt) } : {}), questions: questions.map(({ text, options, correct }) => ({ text: text.trim(), options: options.map((option) => option.trim()), correct })) };
    try { await save({ id, body }).unwrap(); toast.success(id ? "Test saved" : "Draft saved. Publish it when it is ready."); onClose(); }
    catch (error: unknown) { const [name, message] = Object.entries(apiFieldErrors(error))[0] || []; const at = name?.match(/^questions\.(\d+)/); toast.error(message ? `${at ? `Question ${Number(at[1]) + 1}: ` : ""}${message}` : apiErrorMessage(error, "The test could not be saved")); }
  };
  return <form onSubmit={submit} className={`${ui.card} space-y-5`} aria-label={id ? "Edit test" : "New test"}><h2 className={ui.h2}>{id ? "Edit test" : "New test"}</h2>
    <div className="grid gap-4 sm:grid-cols-2"><label className={ui.label}>Title<Input className="mt-1.5" required minLength={3} maxLength={120} {...field("title")} /></label><label className={ui.label}>Skill it proves<Input className="mt-1.5" required maxLength={60} placeholder="React" {...field("skill")} /></label></div>
    <label className={ui.label}>Description (optional)<Textarea className="mt-1.5" rows={2} maxLength={1000} {...field("description")} /></label>
    <div className="grid gap-4 sm:grid-cols-3"><label className={ui.label}>Time limit (minutes)<Input className="mt-1.5" type="number" required min={5} max={120} {...field("timeLimitMinutes")} /></label><label className={ui.label}>Score to pass (%)<Input className="mt-1.5" type="number" required min={10} max={100} {...field("passPercent")} /></label>
      <label className={ui.label}>Questions per person<Input className="mt-1.5" type="number" min={3} max={questions.length} placeholder="All" {...field("questionsPerAttempt")} /></label></div>
    <p className="text-xs text-ink-soft">Ask fewer questions than you write, and each person gets a different random set. Questions and answers are always shown in a random order.</p>
    <ol className="space-y-4">{questions.map((question, index) => <li key={question.key} className="rounded-lg bg-canvas p-4"><div className="flex items-start gap-2"><label className="flex-1 text-sm font-medium text-ink">Question {index + 1}<Textarea className="mt-1.5" required rows={2} maxLength={1000} value={question.text} onChange={(event) => change(question.key, { text: event.target.value })} /></label>
      {questions.length > 3 && <button type="button" className="rounded p-1 text-ink-soft hover:text-ink" aria-label={`Remove question ${index + 1}`} onClick={() => setQuestions((rows) => rows.filter((row) => row.key !== question.key))}><X size={16} /></button>}</div>
      <fieldset className="mt-3 space-y-2"><legend className="text-xs text-ink-soft">Answers. Mark the right one.</legend>{question.options.map((option, at) => <div key={at} className="flex items-center gap-2"><input type="radio" className="accent-brand" name={`correct-${question.key}`} aria-label={`Answer ${at + 1} is right`} checked={question.correct === at} onChange={() => change(question.key, { correct: at })} />
        <Input required maxLength={300} aria-label={`Question ${index + 1}, answer ${at + 1}`} value={option} onChange={(event) => change(question.key, { options: question.options.map((old, place) => place === at ? event.target.value : old) })} />
        {question.options.length > 2 && <button type="button" className="rounded p-1 text-ink-soft hover:text-ink" aria-label={`Remove answer ${at + 1}`} onClick={() => change(question.key, { options: question.options.filter((_old, place) => place !== at), correct: question.correct === at ? 0 : question.correct > at ? question.correct - 1 : question.correct })}><X size={14} /></button>}</div>)}</fieldset>
      {question.options.length < 6 && <button type="button" className="mt-2 text-sm font-medium text-ink underline" onClick={() => change(question.key, { options: [...question.options, ""] })}>Add answer</button>}</li>)}</ol>
    <Button variant="outline" type="button" disabled={questions.length >= 60} onClick={() => setQuestions((rows) => [...rows, keyed(blank())])}><Plus size={16} />Add question</Button>
    <div className="flex gap-2 border-t border-line pt-4"><Button disabled={isLoading}>{isLoading ? "Saving…" : "Save test"}</Button><Button variant="outline" type="button" onClick={onClose}>Cancel</Button></div></form>;
}
