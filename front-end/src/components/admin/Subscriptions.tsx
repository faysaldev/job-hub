"use client";
import { useState } from "react";
import Link from "next/link";
import { Finder, Found, State, useAdminList } from "@/src/components/admin/parts";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Pairs, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS, shortDollars, stateOf } from "@/src/lib/adminRecords";
import { dayMonth, longDay } from "@/src/lib/dates";
import type { OpsRecord } from "@/src/redux/features/operations/operationsApi";

const nameOf = (row: OpsRecord) => row.companyId?.companyName || "A company that was removed";
const planOf = ({ snapshot }: OpsRecord) => snapshot?.name ? `${snapshot.name}${snapshot.priceCents == null ? "" : `, ${shortDollars(snapshot.priceCents, snapshot.currency)}`}` : "Not known";
const ended = (row: OpsRecord) => stateOf("subscriptions", row)[0] === "Ended";
const next = (row: OpsRecord) => !row.paidThrough ? "Not known" : ended(row) ? `Ended ${dayMonth(row.paidThrough)}` : row.cancelAtPeriodEnd ? `None, ends ${dayMonth(row.paidThrough)}` : dayMonth(row.paidThrough);

export default function Subscriptions() {
  const list = useAdminList("subscriptions"), [open, setOpen] = useState<OpsRecord | null>(null);
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.subscriptions.title}>{ADMIN_SECTIONS.subscriptions.about}</PageHeader><Finder list={list} />
    <Found list={list} empty={list.group === "late" ? "Every company has paid." : "No subscriptions in this group."}><Table label="Subscriptions" className="min-w-215"><thead><tr><TableHead className="w-[32%]">Company</TableHead><TableHead className="w-[20%]">Plan</TableHead><TableHead>Next payment</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Open</span></TableHead></tr></thead>
      <tbody>{list.rows.map((row) => <TableRow key={row._id}><TableCell className="max-w-90"><Who picture={<CompanyLogo name={nameOf(row)} src={row.companyId?.companyLogo} className="size-9" />} name={nameOf(row)} /></TableCell><TableCell>{planOf(row)}</TableCell><TableCell>{next(row)}</TableCell><TableCell><State kind="subscriptions" row={row} /></TableCell>
        <TableCell><Button variant="outline" aria-label={`Open ${nameOf(row)}`} onClick={() => setOpen(row)}>Open</Button></TableCell></TableRow>)}</tbody></Table></Found>
    {open && <Dialog open onOpenChange={(on) => { if (!on) setOpen(null); }}><DialogContent aria-describedby={undefined} className="content-start gap-5 sm:max-w-130 sm:p-7"><DialogTitle className="pr-12 wrap-break-word">{nameOf(open)}</DialogTitle>
      <div className="rounded-2xl border border-line bg-gray-50 p-4.5"><Pairs items={[["Plan", planOf(open)], ["State", stateOf("subscriptions", open)[0]], [ended(open) ? "Ended" : "Paid until", open.paidThrough && longDay(open.paidThrough)], ["Goes on after that", !ended(open) && (open.cancelAtPeriodEnd ? "No" : "Yes")], ["Changes to", open.scheduledPlan?.name], ["Customer since", longDay(open.createdAt || "")]]} /></div>
      <p className="text-note text-ink-soft">The company changes or ends its plan itself. Money can be given back in Stripe.</p>
      <DialogBar><Button variant="outline" onClick={() => setOpen(null)}>Close</Button>{open.companyId && <Button asChild variant="outline"><Link href={`/company/${open.companyId._id}`} target="_blank">Open the company page</Link></Button>}</DialogBar></DialogContent></Dialog>}</div>;
}
