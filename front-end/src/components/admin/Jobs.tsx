"use client";
import { useState } from "react";
import JobDecision from "@/src/components/admin/JobDecision";
import { Finder, Found, State, useAdminList } from "@/src/components/admin/parts";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS } from "@/src/lib/adminRecords";
import { shortDay } from "@/src/lib/dates";

export default function Jobs() {
  const list = useAdminList("jobs"), [open, setOpen] = useState<string | null>(null);
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.jobs.title}>{ADMIN_SECTIONS.jobs.about}</PageHeader><Finder list={list} counted={["online", "blocked"]} />
    <Found list={list} empty="No jobs in this group."><Table label="Jobs" className="min-w-215"><thead><tr><TableHead className="w-[36%]">Job</TableHead><TableHead className="w-[24%]">Company</TableHead><TableHead>Posted</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Open</span></TableHead></tr></thead>
      <tbody>{list.rows.map((row) => <TableRow key={row._id}><TableCell><p className="text-field leading-snug font-bold wrap-break-word">{row.title}</p><p className="text-note text-ink-soft">{row.location || (row.locationType === "remote" ? "Remote" : "No place yet")}</p></TableCell>
        <TableCell>{row.company?.companyName || row.author?.name || "No company"}</TableCell><TableCell>{shortDay(row.publishedAt || row.createdAt || "")}</TableCell><TableCell><State kind="jobs" row={row} /></TableCell>
        <TableCell><Button variant="outline" aria-label={`Open ${row.title}`} onClick={() => setOpen(row._id)}>Open</Button></TableCell></TableRow>)}</tbody></Table></Found>
    {open && <JobDecision id={open} onClose={() => setOpen(null)} />}</div>;
}
