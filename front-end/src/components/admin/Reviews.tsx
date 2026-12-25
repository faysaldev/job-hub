"use client";
import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { Finder, Found, useAdminList, useDecide, DecisionDialog } from "@/src/components/admin/parts";
import RejectReview from "@/src/components/admin/RejectReview";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel } from "@/src/components/public/blocks";
import { Stars } from "@/src/components/reviews/Stars";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { ADMIN_SECTIONS, decisionsFor } from "@/src/lib/adminRecords";
import type { OpsRecord } from "@/src/redux/features/operations/operationsApi";

const KNOWN = { hired: "Hired there on JobHub", interviewed: "Interviewed there on JobHub", applied: "Applied there on JobHub" };
const about = (row: OpsRecord) => { const company = row.companyId?.companyName || "a company that was removed"; return row.kind === "interview" ? `Interview for ${row.role || "a job"} at ${company}` : `${row.role || "Employee"} at ${company}, ${row.employment === "current" ? "works here now" : "worked here before"}`; };
const Part = ({ title, text }: { title: string; text?: string }) => text ? <div className="min-w-0 flex-[1_1_240px]"><h3 className="text-sm leading-normal font-bold text-ink">{title}</h3><p className="text-field leading-relaxed wrap-break-word whitespace-pre-line text-ink-soft">{text}</p></div> : null;

function ReviewToRead({ row, busy, publish, refuse, unreply }: { row: OpsRecord; busy: boolean; publish: () => void; refuse: () => void; unreply: () => void }) {
  const flagged = !!(row.check?.names || row.check?.rude), can = decisionsFor("reviews", row).map(({ value }) => value), title = row.title || `Interview at ${row.companyId?.companyName || "a company"}`;
  return <Panel as="article"><div className="flex flex-wrap gap-x-8 gap-y-5"><div className="flex min-w-0 flex-[3_1_420px] flex-col gap-4"><div className="space-y-1.5"><h2 className="text-lg leading-snug font-bold tracking-[-.015em] wrap-break-word text-ink">{title}</h2>
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">{!!row.rating && <Stars value={row.rating} />}<p className="text-note text-ink-soft">{about(row)}</p></div></div>
    <div className="flex flex-wrap gap-x-8 gap-y-3">{row.kind === "interview" ? <><Part title="How it went" text={row.process} /><Part title="Questions they asked" text={row.questions?.join("\n")} /></> : <><Part title="Good" text={row.pros} /><Part title="Could be better" text={row.cons} /></>}</div>
    {row.reply && <div className="rounded-xl bg-gray-50 p-4"><Part title="The company answered" text={row.reply.text} /></div>}
    {row.status === "rejected" && <Notice tone="warning">{row.moderation?.closed ? "Closed for good" : "The author can change it and send it again"}{row.moderation?.reason ? `. Your reason: ${row.moderation.reason}` : "."}</Notice>}</div>
    <div className="flex min-w-0 flex-[1_1_220px] flex-col lg:flex-[0_0_220px] gap-3"><div className="flex flex-wrap gap-1.5">{row.check?.names ? <Badge variant="warning"><TriangleAlert />May name a person</Badge> : <Badge variant="success"><Check />No names found</Badge>}{row.check?.rude ? <Badge variant="warning"><TriangleAlert />Bad language</Badge> : !row.check?.names && <Badge variant="success"><Check />No bad language found</Badge>}{row.evidence && row.evidence !== "none" && <Badge variant="secondary">{KNOWN[row.evidence]}</Badge>}</div>
      {can.includes("published") && <Button className="w-full" variant={flagged || row.status === "rejected" ? "outline" : "default"} disabled={busy} aria-label={`Publish "${title}"`} onClick={publish}>Publish</Button>}
      {row.status !== "rejected" && <Button className="w-full" variant="danger" disabled={busy} aria-label={`${row.status === "published" ? "Take offline" : "Do not publish"} "${title}"`} onClick={refuse}>{row.status === "published" ? "Take it offline" : "Do not publish"}</Button>}
      {row.status === "rejected" && !row.moderation?.closed && <Button className="w-full" variant="danger" disabled={busy} onClick={refuse}>Close it for good</Button>}
      {row.reply && <Button className="w-full" variant="outline" disabled={busy} onClick={unreply}>Remove the answer</Button>}</div></div></Panel>;
}
export default function Reviews() {
  const list = useAdminList("reviews", 10), { decide, saving } = useDecide("reviews"), [refusing, setRefusing] = useState<OpsRecord | null>(null), [reply, setReply] = useState<OpsRecord | null>(null);
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.reviews.title}>{ADMIN_SECTIONS.reviews.about}</PageHeader><Finder list={list} />
    <Found list={list} empty={list.group === "pending" ? "You have read every review." : "No reviews in this group."}>{list.rows.map((row) => <ReviewToRead key={row._id} row={row} busy={saving} publish={() => void decide(row._id, "published", "", "The review is public")} refuse={() => setRefusing(row)} unreply={() => setReply(row)} />)}</Found>
    {refusing && <RejectReview row={refusing} onClose={() => setRefusing(null)} />}
    {reply && <DecisionDialog kind="reviews" id={reply._id} title="Remove the company's answer" options={decisionsFor("reviews", reply).filter(({ value }) => value === "remove-reply")} done={{ "remove-reply": "The answer is removed" }} onClose={() => setReply(null)} />}</div>;
}
