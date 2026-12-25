"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetMyTestsQuery, useGetSkillTestsQuery, useStartTestMutation, type TestAttempt } from "@/src/redux/features/skillTests/skillTestsApi";
import BadgeList from "./BadgeList";
import { confirmAction } from "@/src/lib/confirm";

const day = (value?: string) => value ? new Date(value).toLocaleDateString() : "";
const outcome = (row: TestAttempt) => row.status === "expired" ? "Ran out of time" : row.passed ? `Passed with ${row.score}%` : `Scored ${row.score}%, ${row.passPercent}% needed`;
export default function SeekerTests() {
  const router = useRouter();
  const tests = useGetSkillTestsQuery(undefined, { refetchOnMountOrArgChange: true });
  const mine = useGetMyTestsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, { isLoading }] = useStartTestMutation();
  const attempts = mine.data?.attempts || [], open = attempts.filter((row) => row.status === "invited" || row.status === "active"), done = attempts.filter((row) => row.status === "submitted" || row.status === "expired");
  const begin = async (test: { title: string; minutes: number; testId?: string; attemptId?: string }) => {
    if (!await confirmAction({ title: `Start "${test.title}"?`, description: `You have ${test.minutes} minutes, and the clock keeps running if you leave the page.`, confirmLabel: "Start test" })) return;
    try { const attempt = await start({ testId: test.testId, attemptId: test.attemptId }).unwrap(); router.push(`/job-seeker/tests/${attempt._id}`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The test could not be started")); }
  };
  return <JobSeekerLayout><div className="mx-auto max-w-4xl space-y-6 pb-12">
    <PageHeader kicker="Stand out" title="Skill tests">Pass a test to earn a badge on your profile. Recruiters see the badge, never your score. Tests from an employer are shared with that employer only.</PageHeader>
    {!!mine.data?.badges.length && <section className={ui.card} aria-labelledby="my-badges"><h2 id="my-badges" className={ui.h2}>Your badges</h2><div className="mt-3"><BadgeList skills={mine.data.badges.map((row) => row.skill)} /></div></section>}
    {open.length > 0 && <section className={ui.card} aria-labelledby="open-tests"><h2 id="open-tests" className={ui.h2}>Waiting for you</h2><ul className="divide-y divide-slate-100">{open.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="text-sm"><p className="font-semibold text-[#163B5C]">{row.title}</p><p className="text-slate-600">{row.companyName ? `Sent by ${row.companyName} · ` : ""}{row.timeLimitMinutes} minutes{row.status === "active" ? " · in progress, the clock is running" : row.expiresAt ? ` · take it by ${day(row.expiresAt)}` : ""}</p></div>
      {row.status === "active" ? <button type="button" className={ui.primary} onClick={() => router.push(`/job-seeker/tests/${row._id}`)}>Continue</button> :
        <button type="button" className={ui.primary} disabled={isLoading} onClick={() => void begin({ title: row.title, minutes: row.timeLimitMinutes, attemptId: row._id })}>Start test</button>}</li>)}</ul></section>}
    <section className={ui.card} aria-labelledby="site-tests"><h2 id="site-tests" className={ui.h2}>Tests you can take</h2>
      <ListState loading={tests.isLoading || mine.isLoading} error={tests.isError || mine.isError} retry={() => { void tests.refetch(); void mine.refetch(); }} what="tests" />
      {tests.data && mine.data && !tests.data.length && <Empty>No tests are available yet.</Empty>}
      {tests.data && mine.data && <ul className="divide-y divide-slate-100">{tests.data.map((test) => {
        const last = attempts.find((row) => row.testId === test._id && !row.forCompany), badge = mine.data!.badges.some((row) => row.testId === test._id);
        const wait = last?.retakeAt && new Date(last.retakeAt) > new Date() ? last.retakeAt : "";
        return <li key={test._id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1 text-sm"><p className="font-semibold text-[#163B5C]">{test.title}</p>
          <p className="text-slate-600">{test.skill} · {test.questionCount} questions · {test.timeLimitMinutes} minutes · {test.passPercent}% to pass</p>{test.description && <p className="mt-1 text-slate-600">{test.description}</p>}</div>
          {badge ? <span className="text-sm font-semibold text-emerald-800">Badge earned</span> : last?.status === "active" ? null : wait ? <span className="text-sm text-slate-600">Try again from {day(wait)}</span> :
            <button type="button" className={ui.secondary} disabled={isLoading} onClick={() => void begin({ title: test.title, minutes: test.timeLimitMinutes, testId: test._id })}>{last ? "Try again" : "Start test"}</button>}</li>;
      })}</ul>}</section>
    {done.length > 0 && <section className={ui.card} aria-labelledby="past-tests"><h2 id="past-tests" className={ui.h2}>Your results</h2><ul className="divide-y divide-slate-100 text-sm">{done.map((row) => <li key={row._id} className="flex flex-wrap justify-between gap-2 py-3">
      <span><strong className="text-[#163B5C]">{row.title}</strong>{row.companyName ? ` · for ${row.companyName}` : ""}</span><span className="text-slate-600">{outcome(row)}</span></li>)}</ul></section>}
  </div></JobSeekerLayout>;
}
