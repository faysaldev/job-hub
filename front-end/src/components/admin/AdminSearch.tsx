"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { State } from "@/src/components/admin/parts";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Rows, Who, textLink } from "@/src/components/public/blocks";
import { hostName } from "@/src/lib/adminRecords";
import { useOperationsRecordsQuery, type OpsRecord } from "@/src/redux/features/operations/operationsApi";

function Results({ kind, title, search, show }: { kind: "users" | "companies" | "jobs"; title: string; search: string; show: (row: OpsRecord) => { href: string; picture: ReactNode; name: string; note?: string } }) {
  const { data, isLoading, isError, refetch } = useOperationsRecordsQuery({ kind, page: 1, limit: 5, status: "all", search }, { refetchOnMountOrArgChange: true }), found = data?.data, total = found?.pagination.total || 0;
  return <Panel title={title} note={found ? total ? `${total.toLocaleString("en-US")} found` : "Nothing found" : undefined} action={total > 5 && <Link className={`text-sm ${textLink}`} href={`/admin/${kind}?${new URLSearchParams({ status: "all", q: search })}`}>See all</Link>}>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what={title.toLowerCase()} />
    {total > 0 && <Rows className="*:py-3.5 *:first:pt-0 *:last:pb-0">{found!.records.map((row) => { const { href, picture, name, note } = show(row); return <li key={row._id} className="flex flex-wrap items-center justify-between gap-3"><Who className="flex-[1_1_220px]" picture={picture} name={<Link href={href} className="hover:text-brand">{name}</Link>} note={note} /><State kind={kind} row={row} /></li>; })}</Rows>}</Panel>;
}
/** What the search in the top bar opens: accounts, companies and jobs together. */
export default function AdminSearch() {
  const search = (useSearchParams().get("q") || "").trim().slice(0, 80);
  if (!search) return <div className="flex flex-col gap-6"><PageHeader title="Search">Write a name, an email address, a company or a job title in the search at the top.</PageHeader></div>;
  const list = (kind: string, name: string) => `/admin/${kind}?${new URLSearchParams({ status: "all", q: name.slice(0, 80) })}`;
  return <div className="flex flex-col gap-6"><PageHeader title={`Results for "${search}"`} />
    <Results kind="users" title="Accounts" search={search} show={(row) => ({ href: `/admin/users/${row._id}`, picture: <Avatar name={row.name || row.email} src={row.image} className="size-10" />, name: row.name || row.email || "Account", note: row.email })} />
    <Results kind="companies" title="Companies" search={search} show={(row) => ({ href: list("companies", row.companyName || ""), picture: <CompanyLogo name={row.companyName || "?"} src={row.companyLogo} className="size-10" />, name: row.companyName || "Company without a name", note: hostName(row.website) || undefined })} />
    <Results kind="jobs" title="Jobs" search={search} show={(row) => ({ href: list("jobs", row.title || ""), picture: <CompanyLogo name={row.company?.companyName || row.author?.name || "?"} className="size-10" />, name: row.title || "Job", note: [row.company?.companyName, row.location].filter(Boolean).join(", ") })} /></div>;
}
