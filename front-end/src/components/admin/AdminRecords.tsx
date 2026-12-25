"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import ReviewDialog from "@/src/components/admin/ReviewDialog";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { ADMIN_SECTIONS, decisionsFor, noteOf, statusName, statusOf, statusTone, titleOf } from "@/src/lib/adminRecords";
import { useOperationsRecordsQuery, type OpsRecord, type RecordKind } from "@/src/redux/features/operations/operationsApi";

const day = (value?: string) => value ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";

/** One list of the admin workspace. The filter and page are in the address, so a list can be linked to. */
export default function AdminRecords({ kind }: { kind: RecordKind }) {
  const section = ADMIN_SECTIONS[kind], path = usePathname(), params = useSearchParams();
  const asked = params.get("status") || "", status = section.statuses?.includes(asked) ? asked : "";
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const asks = params.get("q") || "", [typed, setTyped] = useState(asks), search = useDebouncedValue(typed).trim();
  const [open, setOpen] = useState<OpsRecord | null>(null);
  // The search in the top bar opens this list with its words in the address.
  const [lastAsk, setLastAsk] = useState(asks);
  if (asks !== lastAsk) { setLastAsk(asks); if (asks) setTyped(asks); }
  const go = (next: { status?: string; page?: number }) => {
    const to = new URLSearchParams(), value = next.status ?? status;
    if (value) to.set("status", value);
    if ((next.page || 1) > 1) to.set("page", String(next.page));
    window.history.replaceState(null, "", to.size ? `${path}?${to}` : path);
  };
  const { data, isFetching, isError, refetch } = useOperationsRecordsQuery({ kind, page, ...(status ? { status } : {}), ...(search ? { search } : {}) }, { refetchOnMountOrArgChange: true });
  const list = data?.data.kind === kind ? data.data : undefined, pages = list?.pagination.totalPages || 0;
  // The last row of the last page may be gone after a decision.
  useEffect(() => { if (!isFetching && pages && page > pages) go({ page: pages }); });
  const filtered = !!(status || search);
  return <div className="space-y-6">
    <PageHeader title={section.title}>{section.about}</PageHeader>
    {(section.search || section.statuses) && <div role="search" className="flex flex-wrap gap-3">
      {section.search && <div className="relative min-w-56 flex-1 sm:max-w-sm"><Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
        <Input type="search" maxLength={80} aria-label={`Search ${section.title.toLowerCase()}`} placeholder={section.search} className="pl-10" value={typed} onChange={(event) => { setTyped(event.target.value); if (page > 1) go({ page: 1 }); }} /></div>}
      {section.statuses && <NativeSelect aria-label={kind === "users" ? "Kind of account" : "Status"} className="w-auto min-w-48" value={status} onChange={(event) => go({ status: event.target.value })}>
        <option value="">{kind === "users" ? "All accounts" : "Any status"}</option>{section.statuses.map((value) => <option key={value} value={value}>{statusName(value)}</option>)}</NativeSelect>}
    </div>}
    {!list && isError ? <ErrorState title={`Could not load ${section.title.toLowerCase()}`} description="Check your connection and try again." onRetry={() => void refetch()} />
      : !list ? <TableLoading rows={6} />
        : !list.records.length ? <EmptyState title={filtered ? "Nothing matches" : "Nothing here yet"} description={filtered ? "Try another word or status." : "New entries appear here."}>{filtered && <Button variant="outline" onClick={() => { setTyped(""); go({ status: "" }); }}>Clear filters</Button>}</EmptyState>
          : <div className={`space-y-4 transition-opacity ${isFetching ? "opacity-60" : ""}`} aria-busy={isFetching}>
            <Table label={section.title}><thead><tr><TableHead className="w-full">{kind === "audit" ? "Decision" : section.one[0].toUpperCase() + section.one.slice(1)}</TableHead>{kind !== "audit" && <TableHead>Status</TableHead>}<TableHead>Date</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></tr></thead>
              <tbody>{list.records.map((row) => { const now = statusOf(kind, row), title = titleOf(kind, row); return <TableRow key={row._id}>
                <TableCell className="max-w-0 min-w-52"><p className="truncate font-medium text-ink">{title}</p><p className="mt-0.5 truncate text-ink-soft">{noteOf(kind, row)}</p></TableCell>
                {kind !== "audit" && <TableCell><Badge variant={statusTone(now)}>{statusName(now)}</Badge></TableCell>}
                <TableCell className="whitespace-nowrap text-ink-soft">{day(row.createdAt || row.paidAt)}</TableCell>
                <TableCell className="text-right"><Button variant="outline" size="sm" aria-label={`Open ${title}`} onClick={() => setOpen(row)}>{decisionsFor(kind, row).length ? "Review" : "View"}</Button></TableCell></TableRow>; })}</tbody></Table>
            <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft"><span aria-live="polite">{list.pagination.total} in total{pages > 1 && `, page ${page} of ${pages}`}</span>
              {pages > 1 && <span className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1 || isFetching} onClick={() => go({ page: page - 1 })}>Previous</Button><Button variant="outline" size="sm" disabled={page >= pages || isFetching} onClick={() => go({ page: page + 1 })}>Next</Button></span>}</nav>
          </div>}
    {open && <ReviewDialog key={open._id} kind={kind} row={open} onClose={() => setOpen(null)} />}
  </div>;
}
