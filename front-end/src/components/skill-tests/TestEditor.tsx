"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { clockTime } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { cn } from "@/lib/utils";
import { useGetManagedTestQuery, useGetManagedTestsQuery, useSaveTestMutation, useSetTestStatusMutation, type SkillTestInput, type SkillTestSummary, type TestQuestionInput } from "@/src/redux/features/skillTests/skillTestsApi";

const blank = (): TestQuestionInput => ({ text: "", options: ["", ""], correct: 0 });
type Row = TestQuestionInput & { key: number };
let nextKey = 0;
const keyed = (row: TestQuestionInput): Row => ({ text: row.text, options: [...row.options], correct: row.correct, key: nextKey++ });
/** What a question still misses, or nothing. */
const missing = ({ text, options }: TestQuestionInput) => {
  const answers = options.map((option) => option.trim().toLowerCase());
  return text.trim().length < 5 ? "Write the question" : answers.some((answer) => !answer) ? "Fill in every answer" : new Set(answers).size < answers.length ? "Two answers are the same" : "";
};

/** The same questions the person will get, without saving anything. */
function TryIt({ title, questions, pass, onClose }: { title: string; questions: Row[]; pass: number; onClose: () => void }) {
  const [at, setAt] = useState(0), [answers, setAnswers] = useState<Record<number, string>>({}), done = at >= questions.length, right = questions.filter((row) => answers[row.key] === String(row.correct)).length, question = questions[at];
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="content-start gap-5 sm:max-w-155 sm:p-7"><DialogTitle className="pr-12">{title || "Your test"}</DialogTitle><DialogDescription className="text-ink-soft">{done ? "This is only for you. Nothing was saved." : `Question ${at + 1} of ${questions.length}`}</DialogDescription>
    {done ? <Notice tone={right / questions.length * 100 >= pass ? "success" : "warning"}>{right} of {questions.length} right. {right / questions.length * 100 >= pass ? "That passes." : `A person needs ${pass}% to pass.`}</Notice>
      : <RadioCards legend={<span className="text-lg font-bold text-ink">{question.text}</span>} name={`try-${question.key}`} value={answers[question.key] ?? ""} options={question.options.map((label, index) => ({ value: String(index), label }))} onChange={(value) => setAnswers({ ...answers, [question.key]: value })} />}
    <DialogBar><Button variant="outline" onClick={() => done ? onClose() : at ? setAt(at - 1) : onClose()}>{done || !at ? "Close" : "Back"}</Button>{!done && <Button disabled={answers[question.key] === undefined} onClick={() => setAt(at + 1)}>{at === questions.length - 1 ? "Finish" : "Next"}</Button>}</DialogBar></DialogContent></Dialog>;
}

export default function TestEditor({ id, base }: { id: string; base: string }) {
  const fresh = id === "new", { currentData, isError, refetch } = useGetManagedTestQuery(id, { skip: fresh, refetchOnMountOrArgChange: true }), { data: list } = useGetManagedTestsQuery();
  if (!fresh && isError) return <ErrorState title="This test could not be loaded" description="It may have been removed. Check your connection and try again." onRetry={() => void refetch()} />;
  if (!fresh && (!currentData || !list)) return <ListState loading error={false} retry={() => undefined} what="this test" />;
  return <Editor id={fresh ? undefined : id} base={base} initial={fresh ? undefined : currentData} status={list?.tests.find((test) => test._id === id)?.status} />;
}
function Editor({ id, base, initial, status }: { id?: string; base: string; initial?: SkillTestInput; status?: SkillTestSummary["status"] }) {
  const router = useRouter(), online = status === "published", [saved, setSaved] = useState<string>(), [dirty, setDirty] = useState(false), [trying, setTrying] = useState(false), [shown, setShown] = useState(false);
  const [form, setForm] = useState({ title: initial?.title || "", skill: initial?.skill || "", description: initial?.description || "", timeLimitMinutes: String(initial?.timeLimitMinutes ?? 20), passPercent: String(initial?.passPercent ?? 70), questionsPerAttempt: String(initial?.questionsPerAttempt || "") });
  const [questions, setQuestions] = useState<Row[]>(() => (initial?.questions || [blank()]).map(keyed)), [open, setOpen] = useState(questions[0].key), index = Math.max(0, questions.findIndex((row) => row.key === open)), question = questions[index];
  const [save, { isLoading: saving }] = useSaveTestMutation(), [setStatus, { isLoading: publishing }] = useSetTestStatusMutation(), busy = saving || publishing, written = questions.filter((row) => !missing(row)).length;
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => event.preventDefault(); window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  const edit = (next: Partial<TestQuestionInput>) => { setDirty(true); setQuestions((rows) => rows.map((row) => row.key === question.key ? { ...row, ...next } : row)); };
  const field = (name: keyof typeof form) => ({ id: `test-${name}`, value: form[name], onChange: (event: { target: { value: string } }) => { setDirty(true); setForm({ ...form, [name]: event.target.value }); } });
  const add = () => { const row = keyed(blank()); setDirty(true); setQuestions([...questions, row]); setOpen(row.key); };
  const drop = () => { const rows = questions.filter((row) => row.key !== question.key); setDirty(true); setQuestions(rows); setOpen(rows[Math.max(0, index - 1)].key); };
  const dropAnswer = (at: number) => edit({ options: question.options.filter((_option, place) => place !== at), correct: question.correct === at ? 0 : question.correct > at ? question.correct - 1 : question.correct });
  const store = async (publish: boolean) => {
    const gap = questions.find((row) => missing(row));
    const problem = form.title.trim().length < 3 ? "Give the test a name" : !form.skill.trim() ? "Write which skill it proves" : gap ? `Question ${questions.indexOf(gap) + 1}: ${missing(gap).toLowerCase()}` : questions.length < 3 ? "A test needs at least three questions" : "";
    if (problem) { setShown(true); if (gap) setOpen(gap.key); toast.error(problem); return; }
    const body: SkillTestInput = { title: form.title.trim(), skill: form.skill.trim(), ...(form.description.trim() ? { description: form.description.trim() } : {}), timeLimitMinutes: Number(form.timeLimitMinutes), passPercent: Number(form.passPercent),
      ...(form.questionsPerAttempt ? { questionsPerAttempt: Number(form.questionsPerAttempt) } : {}), questions: questions.map(({ text, options, correct }) => ({ text: text.trim(), options: options.map((option) => option.trim()), correct })) };
    try {
      const { data } = await save({ id, body }).unwrap(); setDirty(false); setSaved(new Date().toISOString());
      if (publish) { await setStatus({ id: data._id, status: "published" }).unwrap(); toast.success("The test is online"); router.push(base); return; }
      toast.success(online ? "Changes saved" : "Draft saved"); if (!id) router.replace(`${base}/${data._id}`);
    } catch (error: unknown) {
      const [name, message] = Object.entries(apiFieldErrors(error))[0] || [], at = name?.match(/^questions\.(\d+)/); if (at) setOpen(questions[Number(at[1])]?.key ?? open);
      toast.error(message ? `${at ? `Question ${Number(at[1]) + 1}: ` : ""}${message}` : apiErrorMessage(error, "The test was not saved"));
    }
  };
  const about = <Panel title="About this test"><div className="grid gap-4 sm:grid-cols-2"><Field id="test-title" label="Name" error={shown && form.title.trim().length < 3 ? "Give the test a name" : undefined}><Input maxLength={120} placeholder="Node.js in practice" {...field("title")} /></Field><Field id="test-skill" label="Skill it proves" error={shown && !form.skill.trim() ? "Write which skill it proves" : undefined}><Input maxLength={60} placeholder="Node.js" {...field("skill")} /></Field></div>
    <Field id="test-description" label="What people read before they start"><Textarea rows={2} maxLength={1000} {...field("description")} /></Field></Panel>;
  return <div className="flex flex-col gap-6">
    <PageHeader title={form.title.trim() || "New test"} action={<><Button variant="outline" disabled={!written || written < questions.length} onClick={() => setTrying(true)}><Eye />Try it yourself</Button>{online ? <Button loading={saving} onClick={() => void store(false)}>Save changes</Button> : <><Button variant="outline" loading={saving && !publishing} disabled={busy} onClick={() => void store(false)}>Save draft</Button><Button disabled={busy} onClick={() => void store(true)}>Put it online</Button></>}</>}>{counted(written, "question")} written. {dirty ? "Your changes are not saved yet." : saved ? `Saved at ${clockTime(saved)}.` : id ? "Everything is saved." : "Not saved yet."}</PageHeader>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_290px]" main={<>{!id && about}
      <Panel title={`Question ${index + 1}`} className="gap-4.5" action={questions.length > 1 && <Button type="button" variant="outline" size="icon" aria-label={`Delete question ${index + 1}`} onClick={drop}><Trash2 /></Button>}>
        <Field id="question" label="Question" error={shown && question.text.trim().length < 5 ? "Write the question" : undefined}><Textarea id="question" key={question.key} rows={2} maxLength={1000} value={question.text} onChange={(event) => edit({ text: event.target.value })} /></Field>
        <fieldset className="flex min-w-0 flex-col gap-2.5"><legend className="pb-2 text-sm font-bold text-ink">Answers. Mark the right one.</legend>{question.options.map((option, at) => <div key={at} className="flex items-center gap-3"><input type="radio" name="right" checked={question.correct === at} onChange={() => edit({ correct: at })} aria-label={`Answer ${at + 1} is right`} className="size-5 shrink-0 accent-brand" />
          <Input maxLength={300} aria-label={`Answer ${at + 1}`} value={option} onChange={(event) => edit({ options: question.options.map((old, place) => place === at ? event.target.value : old) })} /><Button type="button" variant="outline" size="icon" disabled={question.options.length < 3} aria-label={`Remove answer ${at + 1}`} onClick={() => dropAnswer(at)}><X /></Button></div>)}
          {shown && question.text.trim().length >= 5 && missing(question) && <p role="alert" className="text-note font-medium text-danger">{missing(question)}</p>}</fieldset>
        {question.options.length < 6 && <Button type="button" variant="outline" className="self-start" onClick={() => edit({ options: [...question.options, ""] })}><Plus />Add an answer</Button>}</Panel>{id && about}</>}
      side={<><Panel title="Questions" className="gap-2">{questions.map((row, at) => <button key={row.key} type="button" aria-current={row.key === question.key} onClick={() => setOpen(row.key)} className={cn("min-h-11 cursor-pointer truncate rounded-lg border px-3.5 text-left text-sm font-semibold", row.key === question.key ? "border-transparent bg-brand-100 text-brand-700" : "border-line bg-white text-ink hover:border-gray-400")}>{at + 1}. {row.text.trim() || "Not written yet"}</button>)}
        {questions.length < 60 && <Button type="button" variant="outline" className="mt-1 w-full" onClick={add}><Plus />Add a question</Button>}</Panel>
        <Panel title="Rules"><Field id="test-timeLimitMinutes" label="Minutes"><Input type="number" min={5} max={120} {...field("timeLimitMinutes")} /></Field><Field id="test-passPercent" label="Needed to pass"><NativeSelect {...field("passPercent")}>{[...new Set([50, 60, 70, 80, 90, 100, Number(form.passPercent)])].sort((a, b) => a - b).map((value) => <option key={value} value={value}>{value}%</option>)}</NativeSelect></Field>
          <Field id="test-questionsPerAttempt" label="Questions each person gets" hint="Fewer than you wrote, and everyone gets a different set."><Input type="number" min={3} max={Math.max(3, questions.length)} placeholder="All" {...field("questionsPerAttempt")} /></Field></Panel></>} />
    {trying && <TryIt title={form.title} questions={questions} pass={Number(form.passPercent)} onClose={() => setTrying(false)} />}
  </div>;
}
