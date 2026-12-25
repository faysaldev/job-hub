"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Braces, Check, Database, Flag, LayoutTemplate, List, Table2, Timer, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Facts, Panel, Rows, Who } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { beforeDay, dayMonth, pastDay } from "@/src/lib/dates";
import { useGetMyTestsQuery, useGetSkillTestsQuery, useStartTestMutation, type TestAttempt } from "@/src/redux/features/skillTests/skillTestsApi";

const outcome = (row: TestAttempt) => row.status === "expired" ? "The time ran out" : row.passed ? `Passed with ${row.score}%` : `${row.score}%, ${row.passPercent}% was needed`;
const iconFor = (skill: string): LucideIcon => /sql|data/i.test(skill) ? Database : /html|css|design|layout/i.test(skill) ? LayoutTemplate : /excel|sheet/i.test(skill) ? Table2 : /script|java|python|react|code|program|node|c#|php/i.test(skill) ? Braces : BadgeCheck;
const length = (questions: number | undefined, minutes: number) => `${questions ? `${questions} questions, ` : ""}${minutes} minutes`;

export default function SeekerTests() { return <JobSeekerLayout><Tests /></JobSeekerLayout>; }
function Tests() {
  const router = useRouter(), tests = useGetSkillTestsQuery(undefined, { refetchOnMountOrArgChange: true }), mine = useGetMyTestsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, { isLoading }] = useStartTestMutation();
  const attempts = mine.data?.attempts || [], sent = attempts.filter((row) => row.forCompany && (row.status === "invited" || row.status === "active")), done = attempts.filter((row) => row.status === "submitted" || row.status === "expired");
  const begin = async (test: { title: string; minutes: number; testId?: string; attemptId?: string }) => {
    if (!await confirmAction({ title: `Start "${test.title}"?`, description: `You have ${test.minutes} minutes. The time keeps running if you leave the page.`, confirmLabel: "Start test" })) return;
    try { const attempt = await start({ testId: test.testId, attemptId: test.attemptId }).unwrap(); router.push(`/job-seeker/tests/${attempt._id}`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The test could not be started")); }
  };
  const loading = tests.isLoading || mine.isLoading, failed = tests.isError || mine.isError;
  return <div className="flex flex-col gap-6"><PageHeader title="Skill tests">Pass a short test and a badge appears on your profile. Employers see the badge, never your score.</PageHeader>
    {sent.length > 0 && <Panel title="Sent by an employer" className="border-brand-200 bg-brand-50"><ul className="flex flex-col gap-4">{sent.map((row) => { const company = row.companyName || "An employer"; return <li key={row._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <Who className="flex-[1_1_260px]" picture={<CompanyLogo name={company} className="size-12" />} name={<span className="text-base">{row.title}</span>} note={row.status === "active" ? `For ${company}. You have started, and the time is running.` : `${company} asks for it${row.expiresAt ? ` ${beforeDay(row.expiresAt)}` : ""}. ${length(row.questionCount, row.timeLimitMinutes)}`} />
      {row.status === "active" ? <Button asChild><Link href={`/job-seeker/tests/${row._id}`}>Continue</Link></Button> : <Button disabled={isLoading} onClick={() => void begin({ title: row.title, minutes: row.timeLimitMinutes, attemptId: row._id })}>Start test</Button>}</li>; })}</ul></Panel>}
    <h2 className="text-prose font-bold tracking-[-.015em] text-ink sm:text-window">Earn a badge</h2>
    <ListState loading={loading} error={failed} retry={() => { void tests.refetch(); void mine.refetch(); }} what="tests" />
    {tests.data && mine.data && !tests.data.length && <Panel><p className="text-field text-ink-soft">There are no tests yet. New ones appear here.</p></Panel>}
    {tests.data && mine.data && <ul className="grid gap-4.5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">{tests.data.map((test) => {
      const last = attempts.find((row) => row.testId === test._id && !row.forCompany), badge = mine.data!.badges.some((row) => row.testId === test._id), wait = last?.retakeAt && new Date(last.retakeAt) > new Date() ? last.retakeAt : "", Icon = iconFor(`${test.skill} ${test.title}`);
      return <li key={test._id} className="flex"><Panel as="article" className="w-full gap-3.5"><div className="flex min-h-7.5 items-center justify-between gap-3"><Icon aria-hidden="true" strokeWidth={1.8} className="size-7.5 text-brand" />{badge && <Badge variant="success"><Check />Passed</Badge>}</div>
        <div className="space-y-1"><h3 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">{test.title}</h3><p className="text-sm leading-relaxed text-ink-soft">{test.description || test.skill}</p></div>
        <Facts items={[[List, `${test.questionCount} questions`], [Timer, `${test.timeLimitMinutes} minutes`], [Flag, `${test.passPercent}% to pass`]]} />
        <div className="mt-auto">{badge ? <Button asChild variant="outline" className="w-full"><Link href="/job-seeker/profile">On your profile</Link></Button> : last?.status === "active" ? <Button asChild className="w-full"><Link href={`/job-seeker/tests/${last._id}`}>Continue</Link></Button>
          : <Button variant="outline" className="w-full" disabled={isLoading || !!wait} aria-label={`${wait ? `Try again from ${dayMonth(wait)}` : last ? "Try again" : "Start test"}: ${test.title}`} onClick={() => void begin({ title: test.title, minutes: test.timeLimitMinutes, testId: test._id })}>{wait ? `Try again from ${dayMonth(wait)}` : last ? "Try again" : "Start test"}</Button>}</div></Panel></li>; })}</ul>}
    <p className="text-note text-ink-soft">Did not pass? You can try the same test again after 7 days.</p>
    {done.length > 0 && <Panel title="Your results" note="Only you see these, and an employer who sent you the test."><Rows className="*:py-3 *:first:pt-1 *:last:pb-0">{done.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p className="text-field text-ink"><strong>{row.title}</strong>{row.companyName ? ` for ${row.companyName}` : ""}</p><p className="text-note text-ink-soft">{outcome(row)}, {pastDay(row.submittedAt || row.createdAt)}</p></li>)}</Rows></Panel>}
  </div>;
}
