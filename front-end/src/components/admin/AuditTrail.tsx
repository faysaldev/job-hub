"use client";
import { DownloadTable, Finder, Found, useAdminList } from "@/src/components/admin/parts";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS, decisionAbout, decisionName } from "@/src/lib/adminRecords";
import { shortPast } from "@/src/lib/dates";

export default function AuditTrail() {
  const list = useAdminList("audit");
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.audit.title} action={<DownloadTable kind="audit" status={list.group} search={list.search}>Download</DownloadTable>}>{ADMIN_SECTIONS.audit.about}</PageHeader><Finder list={list} counted={[]} />
    <Found list={list} empty="No decisions in this group yet."><Table label="Decisions" className="min-w-215"><thead><tr><TableHead className="w-[28%]">Decision</TableHead><TableHead className="w-[26%]">About</TableHead><TableHead className="w-[30%]">Reason</TableHead><TableHead>When</TableHead></tr></thead>
      <tbody>{list.rows.map((row) => <TableRow key={row._id}><TableCell><p className="text-field leading-snug font-bold">{decisionName(row)}</p><p className="text-note text-ink-soft">{row.actor}</p></TableCell><TableCell className="wrap-break-word">{decisionAbout(row)}</TableCell><TableCell className="wrap-break-word">{row.reason || <span className="text-ink-soft">None given</span>}</TableCell><TableCell className="whitespace-nowrap">{shortPast(row.createdAt!)}</TableCell></TableRow>)}</tbody></Table></Found></div>;
}
