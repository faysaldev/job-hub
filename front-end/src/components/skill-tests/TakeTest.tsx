"use client";
import { Button } from "@/src/components/ui/button";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { BadgeCheck, RotateCcw, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import Logo from "@/src/components/common/Logo";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel } from "@/src/components/public/blocks";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { useRequireAccount } from "@/src/hooks/useRequireAccount";
import { dayMonth } from "@/src/lib/dates";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { clock, clockOffset, secondsLeft } from "@/src/lib/skillTest";
import { useGetAttemptQuery, useSubmitTestMutation, type TestAttempt } from "@/src/redux/features/skillTests/skillTestsApi";
import { confirmAction, pendingConfirm } from "@/src/lib/confirm";

const draftKey = (id: string) => `jobhub:test:${id}`;
const savedAnswers = (id: string, count: number): (number | null)[] => {
  try { const saved = JSON.parse(sessionStorage.getItem(draftKey(id)) || "null"); if (Array.isArray(saved) && saved.length === count) return saved; } catch { /* start empty */ }
  return Array(count).fill(null);
};
function Running({ attempt, onDone }: { attempt: TestAttempt; onDone: (result: TestAttempt) => void }) {
  const questions = attempt.questions || [];
  const [answers, setAnswers] = useState(() => savedAnswers(attempt._id, questions.length));
  const [offset] = useState(() => clockOffset(attempt.now));
  const [left, setLeft] = useState(() => secondsLeft(attempt.dueAt!, offset));
  // After a reload, go on with the first question that has no answer.
  const [step, setStep] = useState(() => Math.max(0, answers.indexOf(null)));
  const [submit, { isLoading }] = useSubmitTestMutation();
  const sending = useRef(false);
  const choose = (question: number, option: number) => setAnswers((current) => {
    const next = current.map((answer, index) => index === question ? option : answer);
    try { sessionStorage.setItem(draftKey(attempt._id), JSON.stringify(next)); } catch { /* A reload would lose the answers, nothing more. */ }
    return next;
  });
  const send = useCallback(async () => {
    if (sending.current) return; sending.current = true;
    try {
      const result = await submit({ id: attempt._id, answers }).unwrap();
      try { sessionStorage.removeItem(draftKey(attempt._id)); } catch { /* nothing kept */ }
      onDone(result);
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answers were not sent. Check your connection and press Finish test.")); }
    finally { sending.current = false; }
  }, [answers, attempt._id, onDone, submit]);
  useEffect(() => { const timer = setInterval(() => setLeft(secondsLeft(attempt.dueAt!, offset)), 500); return () => clearInterval(timer); }, [attempt.dueAt, offset]);
  // One automatic try when the time is up; the button stays for a lost connection.
  const autoSent = useRef(false);
  useEffect(() => { if (left > 0 || autoSent.current) return; autoSent.current = true; pendingConfirm()?.answer(false); void send(); }, [left, send]);
  const missing = answers.filter((answer) => answer === null).length, last = questions.length - 1;
  const finish = async () => {
    if (left > 0 && missing && !await confirmAction({ title: "Finish without answering everything?", description: `${missing} ${missing === 1 ? "question has" : "questions have"} no answer.`, confirmLabel: "Finish test" })) return;
    void send();
  };
  const go = (to: number) => { setStep(to); window.scrollTo({ top: 0 }); };
  const question = questions[step];
  return <div className="jobhub-workspace flex min-h-screen flex-col bg-canvas">
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line bg-white px-4 py-3.5 lg:px-9"><div className="flex items-center gap-4"><span className="max-sm:hidden"><Logo href="/job-seeker/tests" /></span><p className="text-base font-bold text-ink">{attempt.title}</p></div>
      <div className="flex items-center gap-3"><Timer aria-hidden="true" className="size-5 text-brand" /><span role="timer" className={cn("text-xl font-bold tabular-nums", left < 60 ? "text-danger" : "text-ink")}>{clock(left)}<span className="sr-only"> left</span></span><Button variant="outline" loading={isLoading} onClick={() => void finish()}>Finish now</Button></div></header>
    <p className="sr-only" aria-live="assertive">{left === 60 ? "One minute left" : left === 0 ? "Time is up" : ""}</p>
    <main id="main-content" className="mx-auto flex w-full max-w-190 flex-1 flex-col gap-7 px-4 py-8 sm:py-12"><h1 className="sr-only">{attempt.title} test</h1>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-field font-bold text-ink">Question {step + 1} of {questions.length}</p><p className="text-note text-ink-soft">Your answers are saved as you go</p></div>
      <progress value={step + 1} max={questions.length} aria-label="Questions" className="jh-progress" />
      <Panel as="div" className="p-5 sm:p-8"><RadioCards key={step} name={`question-${step}`} disabled={left === 0} legend={<span className="block pb-2 text-prose leading-[1.35] font-bold tracking-[-.015em] whitespace-pre-wrap text-ink sm:text-2xl sm:leading-[1.35]">{question?.text}</span>} value={answers[step] === null ? "" : String(answers[step])}
        options={(question?.options || []).map((option, index) => ({ value: String(index), label: option }))} onChange={(value) => choose(step, Number(value))} /></Panel>
      <div className="flex items-center justify-between gap-3"><Button variant="outline" disabled={!step} onClick={() => go(step - 1)}>Back</Button>{step < last ? <Button onClick={() => go(step + 1)}>Next question</Button> : <Button loading={isLoading} onClick={() => void finish()}>Finish test</Button>}</div>
    </main></div>;
}
function Result({ attempt }: { attempt: TestAttempt }) {
  const count = attempt.questionCount || 0, right = Math.round(((attempt.score || 0) / 100) * count), passed = attempt.status === "submitted" && attempt.passed, share = attempt.companyName || "The employer";
  const [title, text] = attempt.status === "invited" ? ["Not started yet", "Start this test from the list of skill tests."]
    : attempt.status === "expired" ? ["The time ran out", "Your answers did not arrive in time, so this test has no result."]
    : [passed ? "You passed" : "Not this time", `${attempt.forCompany ? `${share} sees your result. ` : passed ? "The badge is on your profile now. " : ""}You had ${count ? `${right} of ${count} answers` : `${attempt.score}%`} right.${passed ? "" : ` ${attempt.passPercent}% was needed.`}${attempt.forCompany ? "" : ` Only you see this number.${!passed && attempt.retakeAt ? ` You can try again from ${dayMonth(attempt.retakeAt)}.` : ""}`}`];
  const Icon = passed ? BadgeCheck : attempt.status === "submitted" ? RotateCcw : Timer;
  return <section role="status" className="flex flex-col items-center gap-4.5 rounded-[calc(20px*var(--jh-corner))] border border-line bg-white px-5 py-14 text-center shadow-sm"><span className="grid size-23 place-items-center rounded-full bg-brand-100 text-brand"><Icon aria-hidden="true" strokeWidth={1.8} className="size-10" /></span>
    <h2 className="text-section leading-[1.3] font-bold tracking-[-.015em] text-ink">{title}</h2><p className="max-w-120 text-prose leading-relaxed text-ink-soft">{text}</p>
    <div className="flex flex-wrap justify-center gap-2.5">{passed && !attempt.forCompany && <Button asChild><Link href="/job-seeker/profile">See my profile</Link></Button>}<Button asChild variant={passed && !attempt.forCompany ? "outline" : "default"}><Link href="/job-seeker/tests">{attempt.status === "invited" ? "Open skill tests" : "Take another test"}</Link></Button></div></section>;
}
export default function TakeTest({ id }: { id: string }) {
  const allowed = useRequireAccount("seeker");
  return allowed ? <Test id={id} /> : <WorkspaceLoading />;
}
function Test({ id }: { id: string }) {
  const { data, isLoading, isError, refetch } = useGetAttemptQuery(id, { refetchOnMountOrArgChange: true });
  const [result, setResult] = useState<TestAttempt>();
  const attempt = result || data;
  // A test fills the screen: no menu that leads away while the time runs.
  if (attempt?.status === "active" && attempt.dueAt) return <Running key={attempt._id} attempt={attempt} onDone={setResult} />;
  return <JobSeekerLayout><div className="flex flex-col gap-6"><PageHeader title={attempt?.title || "Skill test"} /><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="this test" />{attempt && <Result attempt={attempt} />}</div></JobSeekerLayout>;
}
