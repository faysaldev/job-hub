"use client";
import { useState } from "react";
import { toast } from "sonner";
import { DownloadTable, Found, State, useAdminList } from "@/src/components/admin/parts";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Strip, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { ADMIN_SECTIONS, dollars, shortDollars } from "@/src/lib/adminRecords";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { dayMonth, shortDay } from "@/src/lib/dates";
import { counted } from "@/src/lib/stages";
import { useOperationsActionMutation, type OpsRecord } from "@/src/redux/features/operations/operationsApi";

export default function Invoices() {
  const list = useAdminList("invoices"), [compare, { isLoading, originalArgs }] = useOperationsActionMutation(), [result, setResult] = useState<{ same: boolean; text: string } | null>(null), sums = list.list?.extra;
  const check = async (row: OpsRecord) => {
    setResult(null);
    try {
      const { data } = await compare({ action: "reconcile-invoice", invoiceId: row._id }).unwrap() as { data: { matches?: boolean; stripePaidCents?: number } }, name = `${row.companyId?.companyName || "A company"}, ${dayMonth(row.paidAt!)}`, ours = dollars(row.amountPaidCents, row.currency);
      setResult(data.matches ? { same: true, text: `${name}: JobHub and Stripe both say ${ours}. Nothing to do.` } : { same: false, text: `${name}: JobHub says ${ours} and Stripe says ${dollars(data.stripePaidCents, row.currency)}. Look at this invoice in Stripe before you do anything.` });
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Stripe did not answer. Please try again.")); }
  };
  return <div className="flex flex-col gap-6"><PageHeader title={ADMIN_SECTIONS.invoices.title} action={<DownloadTable kind="invoices">Download as a table</DownloadTable>}>{ADMIN_SECTIONS.invoices.about}</PageHeader>
    {sums && <Strip items={[["Paid in 30 days", shortDollars(sums.paidCents)], ["Invoices", String(sums.paid ?? 0), "Paid in 30 days"], ["Given back", shortDollars(sums.returnedCents), sums.returned ? `${counted(sums.returned, "refund")} in 30 days` : "No refunds in 30 days"]]} />}
    <Found list={list} empty="No company has paid for a plan yet."><Table label="Invoices" className="min-w-215"><thead><tr><TableHead className="w-[32%]">Company</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Compare</span></TableHead></tr></thead>
      <tbody>{list.rows.map((row) => { const name = row.companyId?.companyName || "A company that was removed"; return <TableRow key={row._id}><TableCell className="max-w-90"><Who picture={<CompanyLogo name={name} src={row.companyId?.companyLogo} className="size-9" />} name={name} /></TableCell><TableCell>{shortDay(row.paidAt || "")}</TableCell><TableCell className="text-right tabular-nums">{dollars(row.amountPaidCents, row.currency)}</TableCell><TableCell><State kind="invoices" row={row} /></TableCell>
        <TableCell><Button variant="outline" aria-label={`Compare the invoice of ${name} with Stripe`} loading={isLoading && originalArgs?.action === "reconcile-invoice" && originalArgs.invoiceId === row._id} disabled={isLoading} onClick={() => void check(row)}>Compare with Stripe</Button></TableCell></TableRow>; })}</tbody></Table></Found>
    {result && <Notice tone={result.same ? "success" : "warning"}>{result.text}</Notice>}</div>;
}
