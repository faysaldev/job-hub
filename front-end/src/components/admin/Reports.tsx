"use client";
import { useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Building2, Clock, Flag, MessageSquare, Star, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import JobDecision from "@/src/components/admin/JobDecision";
import { Finder, Found, State, useAdminList, useDecide } from "@/src/components/admin/parts";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Rows, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { ADMIN_SECTIONS, TARGETS, WRONG, hostName } from "@/src/lib/adminRecords";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { pastDay, shortPast } from "@/src/lib/dates";
import { useRemoveBoothMessageMutation } from "@/src/redux/features/events/eventsApi";
import type { OpsRecord } from "@/src/redux/features/operations/operationsApi";

const ICONS: Record<string, typeof Flag> = { job: BriefcaseBusiness, company: Building2, user: UserRound, review: Star, "event-message": MessageSquare };
const kindOf = (row: OpsRecord) => `About ${(TARGETS[row.targetKind || ""] || "something").replace(" post", "")}`;
/** Where the reported thing can be seen, for an administrator. */
const placeOf = (row: OpsRecord): [string, string] | null => row.targetKind === "job" ? [`/job/${row.targetId}`, "Open the job"] : row.targetKind === "company" ? [`/company/${row.targetId}`, "Open the company page"] : row.targetKind === "user" ? [`/admin/users/${row.targetId}`, "Open the account"]
  : row.targetKind === "review" ? [`/admin/reviews?${new URLSearchParams({ ...(row.target?.status && row.target.status !== "pending" ? { status: row.target.status } : {}), ...(row.target?.note ? { q: row.target.note.slice(0, 80) } : {}) })}`, "Open the review"] : row.chatMessage ? [`/events/${row.chatMessage.eventId}`, "Open the event"] : null;

function ReportCard({ row, onBlock }: { row: OpsRecord; onBlock: () => void }) {
  const { decide, saving } = useDecide("reports"), [remove, { isLoading: removing }] = useRemoveBoothMessageMutation(), { target, chatMessage: message, targetKind } = row, place = placeOf(row);
  const name = message ? `${message.name} wrote in a chat` : target?.name || "It was deleted", closed = row.status === "resolved" || row.status === "dismissed";
  const note = targetKind === "job" ? [target?.note, target?.date && `posted ${pastDay(target.date)}`].filter(Boolean).join(", ") : targetKind === "company" ? hostName(target?.note) : targetKind === "review" ? target?.note : message ? `"${message.text.slice(0, 200)}"` : undefined;
  const drop = async () => {
    if (!await confirmAction({ title: "Remove this message for everyone?", description: "This cannot be undone.", confirmLabel: "Remove message", danger: true })) return;
    try { await remove(row.targetId!).unwrap(); toast.success("Message removed"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The message was not removed")); }
  };
  return <Panel as="article"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 space-y-1"><h2 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">{(row.categories || [row.category || ""]).map((one, index) => index ? WRONG[one]?.toLowerCase() : WRONG[one]).join(", ")}</h2>
    <Facts items={[[ICONS[targetKind || ""] || Flag, kindOf(row)], [Users, `${row.count === 1 ? "One person" : `${row.count} people`} reported it`], [Clock, shortPast(row.createdAt!)]]} /></div><State kind="reports" row={row} /></div>
    <div className="space-y-2 rounded-2xl bg-gray-100 p-4.5">{(row.texts || [row.description || ""]).map((text, index) => <p key={index} className="text-field leading-relaxed wrap-break-word whitespace-pre-line text-ink">&ldquo;{text}&rdquo;</p>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3"><Who className="flex-[1_1_260px]" picture={<CompanyLogo name={targetKind === "job" ? target?.note || name : name} src={target?.logo} className="size-11.5" />} name={name} note={note} />{place && target?.name !== undefined || message ? <Button asChild variant="outline"><Link href={place![0]} target="_blank">{place![1]}</Link></Button> : null}</div>
    {closed ? row.resolutionNote && <p className="text-sm text-ink-soft">Your note: {row.resolutionNote}</p>
      : <div className="flex flex-wrap gap-2.5">{targetKind === "job" && target?.name && !target.blocked && <Button variant="danger" onClick={onBlock}>Block the job</Button>}{message && !message.removed && <Button variant="danger" loading={removing} onClick={() => void drop()}>Remove the message</Button>}
        {(targetKind !== "job" || target?.blocked || !target?.name) && <Button variant="outline" disabled={saving} onClick={() => void decide(row._id, "resolved", "", "The report is closed as handled")}>It is handled</Button>}
        {row.status === "open" && <Button variant="outline" disabled={saving} onClick={() => void decide(row._id, "reviewing", "", "Others see that you are on it")}>I am checking this</Button>}<Button variant="outline" disabled={saving} onClick={() => void decide(row._id, "dismissed", "", "The report is closed without a change")}>Nothing is wrong</Button></div>}</Panel>;
}
export default function Reports() {
  const list = useAdminList("reports", 10), [job, setJob] = useState<string | null>(null), { beingChecked = [], lately = [] } = list.list?.extra || {}, first = list.group === "open";
  const cards = <Found list={list} empty={first ? "No new reports. Everything is answered." : list.group === "reviewing" ? "Nobody is checking a report now." : "No report has been closed yet."}>{list.rows.map((row) => <ReportCard key={row._id} row={row} onBlock={() => setJob(row.targetId!)} />)}</Found>;
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.reports.title}>{ADMIN_SECTIONS.reports.about}</PageHeader><Finder list={list} />
    {first && beingChecked.length > 0 ? <Columns main={cards} side={<Panel title="Being checked"><Rows className="*:first:pt-0 *:last:pb-0">{beingChecked.map((row) => <li key={row._id} className="flex flex-col gap-3"><div className="min-w-0"><p className="text-field leading-normal font-bold wrap-break-word text-ink">{WRONG[row.category || ""]}</p><p className="text-note text-ink-soft">{kindOf(row)}, {row.reviewer || "somebody"} is on it</p></div><Button variant="outline" className="w-full" onClick={() => list.go({ group: "reviewing" })}>Open</Button></li>)}</Rows></Panel>} /> : cards}
    {first && lately.length > 0 && <Panel title="Closed this week"><Rows className="*:first:pt-0 *:last:pb-0">{lately.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-field leading-normal font-bold wrap-break-word text-ink">{WRONG[row.category || ""]}{row.target?.name ? `: ${row.target.name}` : ""}</p><p className="text-note text-ink-soft">{shortPast(row.reviewedAt || row.createdAt!)}</p></div><State kind="reports" row={row} /></li>)}</Rows></Panel>}
    {job && <JobDecision id={job} onClose={() => setJob(null)} />}</div>;
}
