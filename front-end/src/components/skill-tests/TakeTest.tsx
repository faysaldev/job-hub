"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { ListState, ui } from "@/src/components/layout/workspaceUi";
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
  const missing = answers.filter((answer) => answer === null).length;
  const finish = async () => {
    if (left > 0 && missing && !await confirmAction({ title: "Finish without answering everything?", description: `${missing} ${missing === 1 ? "question has" : "questions have"} no answer.`, confirmLabel: "Finish test" })) return;
    void send();
  };
  return <form onSubmit={(event) => { event.preventDefault(); void finish(); }} className="space-y-5">
    <div className="sticky top-16 z-10 flex items-center justify-between rounded-xl border border-[#d9e3ea] bg-white px-5 py-3 shadow-sm"><span className="text-sm text-slate-600">{questions.length - missing} of {questions.length} answered</span>
      <span role="timer" className={`text-lg font-semibold tabular-nums ${left < 60 ? "text-red-700" : "text-[#163B5C]"}`}>{clock(left)}<span className="sr-only"> left</span></span></div>
    <p className="sr-only" aria-live="assertive">{left === 60 ? "One minute left" : left === 0 ? "Time is up" : ""}</p>
    {questions.map((question, index) => <fieldset key={index} className={ui.card} disabled={left === 0}><legend className="sr-only">Question {index + 1}</legend><p className="whitespace-pre-wrap font-medium text-slate-800">{index + 1}. {question.text}</p>
      <div className="mt-3 space-y-2">{question.options.map((option, choice) => <label key={choice} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${answers[index] === choice ? "border-[#163B5C] bg-blue-50" : "border-slate-200 hover:bg-slate-50"}`}>
        <input type="radio" name={`question-${index}`} className="mt-0.5 accent-[#163B5C]" checked={answers[index] === choice} onChange={() => choose(index, choice)} />{option}</label>)}</div></fieldset>)}
    <button className={ui.primary} disabled={isLoading}>{isLoading ? "Sending answers…" : "Finish test"}</button></form>;
}
export default function TakeTest({ id }: { id: string }) {
  const { data, isLoading, isError, refetch } = useGetAttemptQuery(id, { refetchOnMountOrArgChange: true });
  const [result, setResult] = useState<TestAttempt>();
  const attempt = result || data;
  return <JobSeekerLayout><div className="mx-auto max-w-3xl space-y-6 pb-12">
    <header><Link href="/job-seeker/tests" className="text-sm font-medium text-[#456882] hover:underline">All skill tests</Link><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#163B5C]">{attempt?.title || "Skill test"}</h1></header>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="this test" />
    {attempt?.status === "active" && attempt.dueAt && <Running key={attempt._id} attempt={attempt} onDone={setResult} />}
    {attempt && attempt.status !== "active" && <section className={ui.card} role="status">{attempt.status === "invited" ? <p className="text-sm text-slate-700">You have not started this test. Start it from the list of skill tests.</p> : attempt.status === "expired" ? <p className="text-sm text-slate-700">The time ran out before your answers arrived, so this test has no score.</p> : <>
      <h2 className={ui.h2}>{attempt.passed ? "You passed" : "Not passed this time"}</h2><p className="mt-2 text-sm text-slate-700">You scored {attempt.score}%. {attempt.passPercent}% was needed.
        {attempt.forCompany ? ` Your result has been shared with ${attempt.companyName || "the employer"}.` : attempt.passed ? ` Your ${attempt.skill} badge is now on your profile.` : attempt.retakeAt ? ` You can try again from ${new Date(attempt.retakeAt).toLocaleDateString()}. Nobody else sees this result.` : ""}</p></>}</section>}
  </div></JobSeekerLayout>;
}
