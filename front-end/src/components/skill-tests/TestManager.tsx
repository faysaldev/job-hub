"use client";
import { useState } from "react";
import Link from "next/link";
import { CircleSlash, List, MoreVertical, Send, Timer, Upload } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import SendMany from "@/src/components/hiring/SendMany";
import { ListState } from "@/src/components/layout/workspaceUi";
import { Facts, Panel, Rows, Who, textLink } from "@/src/components/public/blocks";
import { Badge, type BadgeVariant } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { pastDay } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useGetManagedTestsQuery, useSetTestStatusMutation, type SkillTestSummary, type TestResult } from "@/src/redux/features/skillTests/skillTestsApi";

export const TEST_LOOK: Record<SkillTestSummary["status"], [string, BadgeVariant]> = { published: ["Online", "success"], draft: ["Draft", "secondary"], archived: ["Not in use", "secondary"] };
const outcome = (row: TestResult): [string, BadgeVariant] => row.status !== "submitted" ? row.status === "expired" ? ["Not done in time", "warning"] : [row.status === "active" ? "Taking it now" : "Not done yet", "secondary"]
  : [`${row.passed ? "Passed" : "Not passed"}${row.right !== undefined && row.questionCount ? `, ${row.right} of ${row.questionCount}` : `, ${row.score}%`}`, row.passed ? "success" : "warning"];

/** Puts a test online or takes it out of use, after asking. */
export function useTestStatus() {
  const [setStatus, { isLoading: saving }] = useSetTestStatusMutation();
  const change = async (test: SkillTestSummary, status: SkillTestSummary["status"]) => {
    if (status === "archived" && !await confirmAction({ title: `Stop using "${test.title}"?`, description: "Nobody new can take it. Results and badges are kept.", confirmLabel: "Stop using it", danger: true })) return;
    try { await setStatus({ id: test._id, status }).unwrap(); toast.success(status === "published" ? "The test is online" : "The test is no longer in use"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The test was not changed")); }
  };
  return { change, saving };
}
/** What else can be done with a test. */
export function TestMenu({ test }: { test: SkillTestSummary }) {
  const { change, saving } = useTestStatus();
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label={`More for ${test.title}`} disabled={saving}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{test.status === "published" ? <DropdownMenuItem variant="destructive" onSelect={() => void change(test, "archived")}><CircleSlash />Stop using it</DropdownMenuItem> : <DropdownMenuItem onSelect={() => void change(test, "published")}><Upload />Put it online</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>;
}

/** The company's own tests, for its recruiters. */
export default function TestManager({ base, canSend }: { base: string; canSend?: boolean }) {
  const { data, isLoading, isError, refetch } = useGetManagedTestsQuery(undefined, { refetchOnMountOrArgChange: true }), [sending, setSending] = useState<string | null>(null);
  if (!data) return <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="tests" />;
  return <><Panel title="Your tests">{data.tests.length ? <Rows className="*:first:pt-1 *:last:pb-0">{data.tests.map((test) => { const [word, look] = TEST_LOOK[test.status]; return <li key={test._id} className="flex flex-wrap items-center gap-x-5 gap-y-3">
    <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5"><div className="flex flex-wrap items-center gap-2.5"><h3 className="text-lg leading-snug font-bold tracking-[-.015em] wrap-break-word text-ink">{test.title}</h3><Badge variant={look}>{word}</Badge></div>
      <Facts items={[[List, counted(test.questionCount, "question")], [Timer, `${test.timeLimitMinutes} minutes`], test.status === "draft" ? [Send, "Not finished"] : [Send, `Sent ${counted(test.sent || 0, "time")}, ${test.passed || 0} passed`]]} /></div>
    <div className="flex gap-2">{canSend && test.status === "published" && <Button variant="outline" onClick={() => setSending(test._id)}><Send />Send</Button>}<Button asChild variant="outline"><Link href={`${base}/${test._id}`}>Edit</Link></Button>
      <TestMenu test={test} /></div></li>; })}</Rows>
    : <p className="text-field text-ink-soft">No tests yet. <Link href={`${base}/new`} className={textLink}>Write the first one</Link></p>}</Panel>
    {!!data.results?.length && <Panel title="Latest results"><Rows className="*:py-3.5 *:last:pb-0">{data.results.map((row, index) => { const [word, look] = outcome(row), name = row.person?.name || "Candidate"; return <li key={index} className="flex flex-wrap items-center justify-between gap-3">
      <Who picture={<Avatar name={name} src={row.person?.image} className="size-10.5" />} name={row.applicationId && canSend ? <Link href={`/recruiter/applicants/${row.applicationId}`} className="hover:text-brand">{name}</Link> : name} note={`${row.title}, ${row.submittedAt ? pastDay(row.submittedAt).replace(/^on /, "") : `sent ${pastDay(row.createdAt).replace(/^on /, "")}`}`} /><Badge variant={look}>{word}</Badge></li>; })}</Rows></Panel>}
    {sending && <SendMany what="test" testId={sending} onClose={() => setSending(null)} />}</>;
}
