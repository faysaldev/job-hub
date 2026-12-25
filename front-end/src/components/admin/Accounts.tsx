"use client";
import Link from "next/link";
import { Finder, Found, State, useAdminList } from "@/src/components/admin/parts";
import Avatar from "@/src/components/common/Avatar";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { useAuth } from "@/src/hooks/useAuth";
import { ADMIN_SECTIONS, ROLES } from "@/src/lib/adminRecords";
import { longDay } from "@/src/lib/dates";

export default function Accounts() {
  const list = useAdminList("users"), { user } = useAuth();
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.users.title}>{ADMIN_SECTIONS.users.about}</PageHeader><Finder list={list} counted={["all", "suspended"]} />
    <Found list={list} empty="Nobody is in this group."><Table label="Accounts" className="min-w-215"><thead><tr><TableHead className="w-[38%]">Person</TableHead><TableHead>Role</TableHead><TableHead>Joined</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Open</span></TableHead></tr></thead>
      <tbody>{list.rows.map((row) => <TableRow key={row._id}><TableCell className="max-w-90"><Who picture={<Avatar name={row.name || row.email} src={row.image} className="size-9" />} name={row.name || "No name yet"} note={row.email} /></TableCell>
        <TableCell>{ROLES[row.role || ""]}</TableCell><TableCell>{longDay(row.createdAt || "")}</TableCell><TableCell><State kind="users" row={row} /></TableCell>
        <TableCell>{row._id === user?._id ? <span className="text-note text-ink-soft">You</span> : <Button asChild variant="outline"><Link href={`/admin/users/${row._id}`} aria-label={`Open ${row.name || row.email}`}>Open</Link></Button>}</TableCell></TableRow>)}</tbody></Table></Found></div>;
}
