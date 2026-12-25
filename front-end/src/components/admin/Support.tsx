"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Mail } from "lucide-react";
import { Finder, Found, State, useAdminList, useDecide } from "@/src/components/admin/parts";
import Avatar from "@/src/components/common/Avatar";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { ADMIN_SECTIONS, ROLES, decisionsFor, sentence } from "@/src/lib/adminRecords";
import { clockTime, monthYear, pastDay } from "@/src/lib/dates";
import type { OpsRecord } from "@/src/redux/features/operations/operationsApi";

const day = (row: OpsRecord) => pastDay(row.createdAt!).replace(/^on /, "");
/** Opens the reader's own mail program with the address and subject filled in. */
const answer = (row: OpsRecord) => `mailto:${encodeURIComponent(row.email || "")}?subject=${encodeURIComponent(`Re: ${row.subject || "Your message to JobHub"}`)}`;
const DONE: Record<string, string> = { in_progress: "Others see that you are on it", resolved: "The request is done", open: "The request is open again" };

export default function Support() {
  const list = useAdminList("support"), { decide, saving } = useDecide("support"), [chosen, setChosen] = useState(""), detail = useRef<HTMLDivElement>(null), row = list.rows.find(({ _id }) => _id === chosen) || list.rows[0];
  const open = (id: string) => { setChosen(id); if (window.matchMedia("(width < 64rem)").matches) detail.current?.scrollIntoView({ block: "start" }); };
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.support.title}>{ADMIN_SECTIONS.support.about}</PageHeader><Finder list={list} />
    <Found list={list} empty={list.group === "open" ? "No open requests. Everyone has an answer." : "No requests in this group."}>{row && <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
      <ul aria-label="Requests" className="flex flex-col gap-0.5 rounded-2xl border border-line bg-white p-2 shadow-sm">{list.rows.map((one) => <li key={one._id}><button type="button" aria-current={one === row} onClick={() => open(one._id)} className="group w-full cursor-pointer rounded-xl px-4 py-3.5 text-left transition-colors hover:bg-gray-50 aria-[current=true]:bg-brand-100"><span className="block text-field leading-snug font-bold wrap-break-word text-ink group-aria-[current=true]:text-brand-700">{one.subject || "No subject"}</span><span className="block text-note text-ink-soft">{one.fullName}, {day(one)}</span></button></li>)}</ul>
      <div ref={detail} className="min-w-0 scroll-mt-24"><Panel className="gap-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 space-y-1"><h2 className="text-window leading-snug font-bold tracking-[-.015em] wrap-break-word text-ink">{row.subject || "No subject"}</h2><p className="text-note wrap-break-word text-ink-soft">{row.fullName}, {row.email}, {day(row)} at {clockTime(row.createdAt!)}{row.department ? `, about ${sentence(row.department).toLowerCase()}` : ""}</p></div><State kind="support" row={row} /></div>
        <p className="text-base leading-relaxed wrap-break-word whitespace-pre-line text-ink">{row.message}</p>
        {row.account ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-gray-50 p-4.5"><Who className="flex-[1_1_220px]" picture={<Avatar name={row.account.name} src={row.account.image} className="size-10.5" />} name={row.account.name || row.email} note={`${ROLES[row.account.role]}${row.account.createdAt ? ` since ${monthYear(row.account.createdAt)}` : ""}`} /><Button asChild variant="outline"><Link href={`/admin/users/${row.account._id}`}>Open account</Link></Button></div>
          : <p className="rounded-2xl border border-line bg-gray-50 p-4.5 text-sm text-ink-soft">No account on JobHub has this email address.</p>}
        <div className="flex flex-wrap gap-2.5"><Button asChild><a href={answer(row)}><Mail />Answer by email</a></Button>{decisionsFor("support", row).filter(({ value }) => value !== "open" || row.status === "resolved").map(({ value, send }) => <Button key={value} variant="outline" disabled={saving} onClick={() => void decide(row._id, value, "", DONE[value])}>{value === "resolved" && <Check />}{send}</Button>)}</div></Panel></div></div>}</Found></div>;
}
