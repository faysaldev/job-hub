"use client";
import { CircleX, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Finder, Found, State, useAdminList } from "@/src/components/admin/parts";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS } from "@/src/lib/adminRecords";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { clockTime, pastDay, shortPast } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useOperationsActionMutation } from "@/src/redux/features/operations/operationsApi";

const time = (value: string) => { const day = shortPast(value); return day.startsWith("Today") ? day : `${day}, ${clockTime(value)}`; };
export default function StripeEvents() {
  const list = useAdminList("stripe-events"), [send, { isLoading }] = useOperationsActionMutation(), failed = list.list?.extra?.failed || [];
  const again = async (eventId: string) => { try { await send({ action: "retry-stripe-event", eventId }).unwrap(); toast.success("The event went through"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The event failed again")); void list.refetch(); } };
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS["stripe-events"].title}>{ADMIN_SECTIONS["stripe-events"].about}</PageHeader><Finder list={list} counted={["failed", "processing", "processed"]} />
    {failed.map((row) => <section key={row._id} aria-label={`${row.type} failed`} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-white p-5 shadow-sm sm:p-6"><div className="flex min-w-0 flex-[1_1_320px] items-center gap-3.5"><CircleX aria-hidden="true" strokeWidth={1.8} className="size-6.5 shrink-0 text-danger" /><div className="min-w-0"><h2 className="text-base leading-normal font-bold wrap-break-word text-ink">{row.type} did not go through</h2><p className="text-note wrap-break-word text-ink-soft">{(row.lastError || "The reason is not known").replace(/\.$/, "")}. Tried {counted(row.attempts || 1, "time")}, last at {clockTime(row.updatedAt || row.createdAt!)} {pastDay(row.updatedAt || row.createdAt!)}.</p></div></div>
      <Button loading={isLoading} onClick={() => void again(row._id)}>{!isLoading && <RefreshCw />}Try again</Button></section>)}
    <Found list={list} empty={list.group === "failed" ? "Nothing has failed." : list.group === "processing" ? "Nothing is being handled right now." : "No messages from Stripe yet."}><Table label="Stripe events" className="min-w-190"><thead><tr><TableHead className="w-[40%]">Event</TableHead><TableHead className="w-[22%]">Company</TableHead><TableHead className="w-[20%]">Time</TableHead><TableHead>State</TableHead></tr></thead>
      <tbody>{list.rows.map((row) => <TableRow key={row._id}><TableCell className="font-bold break-all">{row.type}</TableCell><TableCell>{row.companyId?.companyName || <span className="text-ink-soft">Not found</span>}</TableCell><TableCell>{time(row.createdAt!)}</TableCell><TableCell><State kind="stripe-events" row={row} /></TableCell></TableRow>)}</tbody></Table></Found></div>;
}
