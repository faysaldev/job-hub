"use client";
import { useState } from "react";
import Link from "next/link";
import { DecisionDialog, Finder, Found, State, useAdminList } from "@/src/components/admin/parts";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Pairs, Who, textLink } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS, decisionsFor, hostName } from "@/src/lib/adminRecords";
import { pastDay, shortDay } from "@/src/lib/dates";
import { useCompanyFactsQuery, type OpsRecord } from "@/src/redux/features/operations/operationsApi";

function CheckCompany({ row, onClose }: { row: OpsRecord; onClose: () => void }) {
  const { data: facts, isError } = useCompanyFactsQuery(row._id, { refetchOnMountOrArgChange: true }), name = row.companyName || "this company", options = decisionsFor("companies", row), { status, requestedAt, reason } = row.verification || {}, site = facts && hostName(facts.website);
  return <DecisionDialog kind="companies" id={row._id} title={options.length ? `Check ${name}` : name} options={options} send={{ verified: `Verify ${name}` }} done={{ verified: `${name} has the badge now`, rejected: "The request is turned down" }} onClose={onClose}>
    <div className="flex flex-wrap items-center justify-between gap-3"><Who picture={<CompanyLogo name={name} src={row.companyLogo} className="size-13" />} name={name} note={status === "pending" ? `Asked for the badge${requestedAt ? ` ${pastDay(requestedAt)}` : ""}` : status === "verified" ? "Has the badge" : "Has no badge"} /><Link href={`/company/${row._id}`} target="_blank" className={`text-sm ${textLink}`}>Open the company page</Link></div>
    {status === "rejected" && reason && <Notice tone="warning">Turned down last time: {reason}</Notice>}
    <div className="rounded-2xl border border-line bg-gray-50 p-4.5">{facts ? <Pairs items={[["Website", site ? <a href={/^https?:/i.test(facts.website!) ? facts.website : `https://${facts.website}`} target="_blank" rel="noopener noreferrer nofollow" className="underline-offset-4 hover:underline">{site}</a> : "None given"], ["Email of the owner", facts.owner?.email || "No owner"], ["Email fits the website", facts.emailFits ? "Yes" : <span className="text-warn">No</span>],
      ["Open jobs", String(facts.openJobs)], ["Reports", facts.reports ? <span className="text-danger">{facts.reports}</span> : "None"], ["Plan", facts.plan]]} /> : isError ? <p className="text-sm text-ink-soft">The details did not load. Close this window and try again.</p> : <Skeleton className="h-36" />}</div></DecisionDialog>;
}
export default function Companies() {
  const list = useAdminList("companies"), [open, setOpen] = useState<OpsRecord | null>(null);
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.companies.title}>{ADMIN_SECTIONS.companies.about}</PageHeader><Finder list={list} />
    <Found list={list} empty={list.group === "pending" ? "No company is waiting for the badge." : "No companies in this group."}><Table label="Companies" className="min-w-215"><thead><tr><TableHead className="w-[34%]">Company</TableHead><TableHead className="w-[24%]">Website</TableHead><TableHead>Asked</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Open</span></TableHead></tr></thead>
      <tbody>{list.rows.map((row) => { const name = row.companyName || "Company without a name", check = decisionsFor("companies", row).length > 0; return <TableRow key={row._id}><TableCell className="max-w-90"><Who picture={<CompanyLogo name={name} src={row.companyLogo} className="size-9" />} name={name} note={row.industries} /></TableCell>
        <TableCell className="break-all">{hostName(row.website) || <span className="text-ink-soft">None given</span>}</TableCell><TableCell>{row.verification?.requestedAt && shortDay(row.verification.requestedAt)}</TableCell><TableCell><State kind="companies" row={row} /></TableCell>
        <TableCell><Button variant={check ? "default" : "outline"} aria-label={`${check ? "Check" : "View"} ${name}`} onClick={() => setOpen(row)}>{check ? "Check" : "View"}</Button></TableCell></TableRow>; })}</tbody></Table></Found>
    {open && <CheckCompany row={open} onClose={() => setOpen(null)} />}</div>;
}
