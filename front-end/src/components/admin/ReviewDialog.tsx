"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { errorProps } from "@/src/components/feedback/FieldError";
import { actionFor, decisionsFor, dollars, needsReason, pageOf, sentence, statusName, statusOf, statusTone, takesReason, titleOf, ADMIN_SECTIONS } from "@/src/lib/adminRecords";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { useRemoveBoothMessageMutation } from "@/src/redux/features/events/eventsApi";
import { useOperationsActionMutation, type OpsRecord, type RecordKind } from "@/src/redux/features/operations/operationsApi";

const EVIDENCE = { hired: "The author was hired by this company on JobHub.", interviewed: "The author had an interview with this company on JobHub.",
  applied: "The author applied to this company on JobHub.", none: "JobHub has no record of the author with this company." };
const when = (value?: string) => value && new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const facts = (kind: RecordKind, row: OpsRecord): Array<[string, ReactNode]> => {
  const by: Record<RecordKind, Array<[string, ReactNode]>> = {
    companies: [["Website", row.website], ["Place", row.companyLocation], ["Last reason", row.verification?.reason], ["Joined", when(row.createdAt)]],
    jobs: [["Posted by", [row.author?.name, row.author?.email].filter(Boolean).join(", ")], ["Apply by", when(row.applicationDeadline)], ["Why it was blocked", row.moderation?.status === "blocked" && row.moderation.reason], ["Created", when(row.createdAt)]],
    users: [["Email", row.email], ["Kind of account", statusName(row.role || "")], ["Why it was suspended", row.suspendedAt && row.suspensionReason], ["Joined", when(row.createdAt)]],
    reports: [["What was reported", row.description], ["Note", row.resolutionNote], ["Sent", when(row.createdAt)]],
    reviews: [["What we know", EVIDENCE[row.evidence || "none"]], ["Rating", row.rating && `${row.rating} of 5`], ["Good", row.pros], ["Not good", row.cons], ["How it went", row.process], ["Questions asked", row.questions?.join("\n")], ["Company reply", row.reply?.text], ["Last reason", row.moderation?.reason]],
    support: [["From", [row.fullName, row.email].filter(Boolean).join(", ")], ["Topic", sentence(row.department)], ["Message", row.message], ["Note", row.resolutionNote], ["Sent", when(row.createdAt)]],
    subscriptions: [["Plan", row.snapshot?.name], ["Paid until", when(row.paidThrough)], ["Renews", row.paidThrough && (row.cancelAtPeriodEnd ? "No, it ends on that day" : "Yes")]],
    invoices: [["Amount", dollars(row.amountPaidCents, row.currency)], ["Plan", row.planKey && `${sentence(row.planKey)}, version ${row.planVersion}`], ["Paid", when(row.paidAt)], ["Refunded", when(row.reversedAt)], ["Stripe number", row.stripeInvoiceId]],
    "stripe-events": [["Stripe number", row._id], ["Attempts", row.attempts], ["Last error", row.lastError], ["Received", when(row.createdAt)]],
    audit: [["Before", sentence(row.before)], ["After", sentence(row.after)], ["Reason", row.reason], ["Record", `${sentence(row.targetKind)} ${row.targetId}`], ["Decided by", String(row.actorId || "")], ["Date", when(row.createdAt)]],
  };
  return by[kind].filter(([, value]) => value);
};

/** Everything known about one record, and the decisions that are possible now. */
export default function ReviewDialog({ kind, row, onClose }: { kind: RecordKind; row: OpsRecord; onClose: () => void }) {
  const choices = decisionsFor(kind, row), now = statusOf(kind, row), page = pageOf(kind, row);
  const [choice, setChoice] = useState(choices[0]?.value || ""), [reason, setReason] = useState(""), [problem, setProblem] = useState("");
  const [compared, setCompared] = useState<{ matches?: boolean; stripePaidCents?: number }>();
  const [removed, setRemoved] = useState(!!row.chatMessage?.removed);
  const [submit, { isLoading: saving }] = useOperationsActionMutation(), [removeMessage, { isLoading: removing }] = useRemoveBoothMessageMutation();
  const decision = choices.find(({ value }) => value === choice), must = needsReason(decision);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    const action = decision && actionFor(kind, row._id, decision.value, reason.trim());
    if (!action) return;
    if (must && reason.trim().length < 5) { setProblem("Write a reason of at least 5 characters."); document.getElementById("admin-reason")?.focus(); return; }
    try {
      const { data } = await submit(action).unwrap();
      if (kind === "invoices") { setCompared(data); return; }
      toast.success("Decision saved"); onClose();
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The decision was not saved. Refresh the page and try again.")); }
  };
  const dropMessage = async () => {
    if (!await confirmAction({ title: "Remove this message for everyone?", description: "This cannot be undone.", confirmLabel: "Remove message", danger: true })) return;
    try { await removeMessage(row.targetId!).unwrap(); setRemoved(true); toast.success("Message removed"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The message was not removed")); }
  };
  return <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}><DialogContent className="sm:max-w-xl">
    <DialogHeader><DialogTitle className="pr-10 break-words">{titleOf(kind, row)}</DialogTitle><DialogDescription asChild><div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start"><span className="sr-only">Details of this {ADMIN_SECTIONS[kind].one}</span>
      {kind !== "audit" && <Badge variant={statusTone(now)}>{statusName(now)}</Badge>}{page && <Link href={page.href} target="_blank" className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">{page.label}<ExternalLink aria-hidden="true" className="size-3.5" /></Link>}</div></DialogDescription></DialogHeader>
    <dl className="space-y-3 rounded-2xl bg-canvas p-4 text-sm">{facts(kind, row).map(([label, value]) => <div key={label} className="grid gap-x-4 sm:grid-cols-[9rem_minmax(0,1fr)]"><dt className="text-ink-soft">{label}</dt><dd className="whitespace-pre-wrap break-words text-ink">{value}</dd></div>)}</dl>
    {row.chatMessage && <div className="rounded-2xl border border-line p-4 text-sm"><p className="text-ink-soft">{row.chatMessage.name} wrote</p><p className="mt-1 whitespace-pre-wrap break-words text-ink">{row.chatMessage.text}</p>
      {removed ? <p className="mt-3 font-medium text-ink">This message has been removed.</p> : <Button type="button" variant="outline" size="sm" className="mt-3" loading={removing} onClick={() => void dropMessage()}>Remove message</Button>}</div>}
    {compared && <Notice tone={compared.matches ? "success" : "warning"}>{compared.matches ? "Stripe has the same amount." : `Stripe has ${dollars(compared.stripePaidCents)}. Look at this invoice in Stripe before you do anything.`}</Notice>}
    {choices.length > 0 ? <form onSubmit={send} noValidate className="space-y-4">
      {choices.length > 1 && <Field id="admin-choice" label="Your decision"><NativeSelect id="admin-choice" value={choice} onChange={(event) => { setChoice(event.target.value); setProblem(""); }}>{choices.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>}
      <p className="text-sm text-ink-soft">{decision?.effect}</p>
      {takesReason(kind) && <Field id="admin-reason" label={kind === "reviews" ? "Reason, which the author can read" : must ? "Reason" : "Note for other administrators"} required={must} error={problem}>
        <Textarea id="admin-reason" rows={3} maxLength={1000} value={reason} onChange={(event) => { setReason(event.target.value); setProblem(""); }} {...errorProps("admin-reason", problem)} /></Field>}
      <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Close</Button><Button type="submit" variant={must ? "destructive" : "default"} loading={saving}>{choices.length > 1 ? "Save decision" : decision?.label}</Button></DialogFooter>
    </form> : <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Close</Button></DialogFooter>}
  </DialogContent></Dialog>;
}
