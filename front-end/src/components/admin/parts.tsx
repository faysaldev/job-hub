"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Download, Search } from "lucide-react";
import { toast } from "sonner";
import { errorProps } from "@/src/components/feedback/FieldError";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { ADMIN_SECTIONS, actionFor, groupOf, stateOf, type Decision } from "@/src/lib/adminRecords";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { saveFile } from "@/src/lib/download";
import { useExportTableMutation, useOperationsActionMutation, useOperationsRecordsQuery, type OpsRecord, type RecordKind } from "@/src/redux/features/operations/operationsApi";

/** One admin list. Its group, words and page are in the address, so that a list can be linked to. */
export function useAdminList(kind: RecordKind, limit = 20) {
  const path = usePathname(), params = useSearchParams(), group = groupOf(kind, params.get("status")), page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const asked = params.get("q") || "", [typed, setTyped] = useState(asked), search = useDebouncedValue(typed, 300).trim();
  const go = (next: { group?: string; page?: number }) => {
    const to = new URLSearchParams(), value = next.group ?? group;
    if (value !== groupOf(kind, null)) to.set("status", value);
    if (search) to.set("q", search);
    if ((next.page || 1) > 1) to.set("page", String(next.page));
    window.history.replaceState(null, "", to.size ? `${path}?${to}` : path);
  };
  const { data, isFetching, isError, refetch } = useOperationsRecordsQuery({ kind, page, limit, status: group, ...(search ? { search } : {}) }, { refetchOnMountOrArgChange: true });
  const list = data?.data.kind === kind ? data.data : undefined, pages = list?.pagination.totalPages || 0;
  // The last row of the last page may be gone after a decision.
  useEffect(() => { if (!isFetching && pages && page > pages) go({ page: pages }); });
  return { kind, group, page, search, typed, list, rows: list?.records || [], counts: list?.counts || {}, busy: isFetching, failed: isError && !list, refetch, go, type: (text: string) => { setTyped(text); if (page > 1) go({}); } };
}
type List = ReturnType<typeof useAdminList>;

/** The words to look for on the left, the groups on the right. `counted` names the groups that show how many they hold. */
export function Finder({ list, counted }: { list: List; counted?: string[] }) {
  const { search, groups } = ADMIN_SECTIONS[list.kind];
  return <div className="flex flex-wrap items-center justify-between gap-4">
    {search && <div role="search" className="relative w-full sm:w-60.5"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-soft" />
      <Input type="search" maxLength={80} aria-label={`Search ${ADMIN_SECTIONS[list.kind].title.toLowerCase()}`} placeholder={search} className="pl-10.5" value={list.typed} onChange={(event) => list.type(event.target.value)} /></div>}
    <Tabs value={list.group} onValueChange={(group) => list.go({ group })}><TabsList aria-label={`Which ${ADMIN_SECTIONS[list.kind].title.toLowerCase()}`}>{groups.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}{list.list && (!counted || counted.includes(value)) ? ` ${(list.counts[value] || 0).toLocaleString("en-US")}` : ""}</TabsTrigger>)}</TabsList></Tabs></div>;
}
/** The list itself, or why there is none. */
export function Found({ list, empty, children }: { list: List; empty: string; children: ReactNode }) {
  const { title } = ADMIN_SECTIONS[list.kind];
  if (list.failed) return <ErrorState title={`Could not load ${title.toLowerCase()}`} description="Check your connection and try again." onRetry={() => void list.refetch()} />;
  if (!list.list) return <TableLoading rows={6} />;
  if (!list.rows.length) return <div className="rounded-2xl border border-line bg-white p-6 text-field text-ink-soft shadow-sm">{list.search ? `Nothing in this group matches "${list.search}".` : empty}</div>;
  return <div className={`flex flex-col gap-4 transition-opacity ${list.busy ? "opacity-70" : ""}`} aria-busy={list.busy}>{children}<Below list={list} /></div>;
}
function Below({ list: { list, page, busy, go } }: { list: List }) {
  const { total, limit, totalPages } = list!.pagination, first = (page - 1) * limit + 1;
  return total > 5 || totalPages > 1 ? <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-note text-ink-soft">{first.toLocaleString("en-US")} to {Math.min(total, page * limit).toLocaleString("en-US")} of {total.toLocaleString("en-US")}</p>
    {totalPages > 1 && <span className="flex gap-2"><Button variant="outline" disabled={page <= 1 || busy} onClick={() => go({ page: page - 1 })}>Before</Button><Button variant="outline" disabled={page >= totalPages || busy} onClick={() => go({ page: page + 1 })}>Next</Button></span>}</nav> : null;
}
export function State({ kind, row }: { kind: RecordKind; row: OpsRecord }) { const [word, tone] = stateOf(kind, row); return <Badge variant={tone}>{word}</Badge>; }

/** Sends one decision and says so. Answers whether it was saved. */
export function useDecide(kind: RecordKind) {
  const [send, { isLoading: saving }] = useOperationsActionMutation();
  const decide = async (id: string, decision: string, reason = "", done = "Decision saved") => {
    try { await send(actionFor(kind, id, decision, reason)!).unwrap(); toast.success(done); return true; }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The decision was not saved. Refresh the page and try again.")); return false; }
  };
  return { decide, saving };
}
/** What is known about something, and the decision about it. Whatever takes something away needs a reason. */
export function DecisionDialog({ kind, id, title, options, send, reasonNote = "Kept in the audit trail", done, onClose, children }: { kind: RecordKind; id: string; title: string; options: Decision[]; /** Another word for the button of a decision. */ send?: Record<string, string>; reasonNote?: string; done?: Record<string, string>; onClose: () => void; children?: ReactNode }) {
  const [choice, setChoice] = useState(options[0]?.value || ""), [reason, setReason] = useState(""), [problem, setProblem] = useState(""), { decide, saving } = useDecide(kind);
  const decision = options.find(({ value }) => value === choice) || options[0];
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!decision) return;
    if ((decision.danger || decision.why) && reason.trim().length < 5) { setProblem("Write a reason of at least 5 characters."); document.getElementById("admin-reason")?.focus(); return; }
    if (await decide(id, decision.value, reason.trim(), done?.[decision.value])) onClose();
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-170 sm:p-7"><form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-5">
    <DialogTitle className="pr-12 wrap-break-word">{title}</DialogTitle>{children}
    {options.length > 1 && <RadioCards legend={<span className="font-bold text-ink">Your decision</span>} name="admin-choice" value={decision?.value || ""} onChange={(value) => { setChoice(value); setProblem(""); }} options={options} />}
    {options.length === 1 && <p className="text-field text-ink-soft">{decision.note}</p>}
    {decision && <Field id="admin-reason" label="Reason" error={problem}><Textarea id="admin-reason" rows={2} maxLength={1000} placeholder={reasonNote} value={reason} onChange={(event) => { setReason(event.target.value); setProblem(""); }} {...errorProps("admin-reason", problem)} /></Field>}
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>{decision ? "Cancel" : "Close"}</Button>{decision && <Button variant={decision.danger ? "danger" : "default"} loading={saving}>{send?.[decision.value] || decision.send}</Button>}</DialogBar></form></DialogContent></Dialog>;
}
/** Everything in the list, as a file for a spreadsheet. */
export function DownloadTable({ kind, status, search, children }: { kind: "invoices" | "audit"; status?: string; search?: string; children: ReactNode }) {
  const [load, { isLoading }] = useExportTableMutation();
  // The mark at the start tells spreadsheets how to read letters such as é.
  const save = async () => { try { saveFile(`\uFEFF${await load({ kind, ...(status ? { status } : {}), ...(search ? { search } : {}) }).unwrap()}`, `jobhub-${kind}.csv`, "text/csv;charset=utf-8"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The table was not downloaded. Please try again.")); } };
  return <Button variant="outline" loading={isLoading} onClick={() => void save()}>{!isLoading && <Download />}{children}</Button>;
}
