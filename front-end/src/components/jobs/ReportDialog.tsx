"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useSubmitAbuseReportMutation, type AbuseReport } from "@/src/redux/features/operations/operationsApi";

/** A report to staff, in its own window. */
export default function ReportDialog({ title, note, targetKind, targetId, onClose }: { title: string; note: string; targetKind: AbuseReport["targetKind"]; targetId: string; onClose: () => void }) {
  const [category, setCategory] = useState<AbuseReport["category"]>("harassment"), [description, setDescription] = useState(""), [send, { isLoading }] = useSubmitAbuseReportMutation();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await send({ targetKind, targetId, category, description: description.trim() }).unwrap(); toast.success("Report sent. We look into it."); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The report was not sent. Please try again.")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="sm:max-w-md"><form onSubmit={submit} className="grid gap-5">
    <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription className="leading-6">{note}</DialogDescription></DialogHeader>
    <Field id="report-what" label="What is wrong?"><NativeSelect id="report-what" value={category} onChange={(event) => setCategory(event.target.value as AbuseReport["category"])}><option value="harassment">Rude or threatening</option><option value="fraud">It looks like fraud</option><option value="misleading">Misleading information</option><option value="spam">Spam</option><option value="other">Something else</option></NativeSelect></Field>
    <Field id="report-text" label="What happened?" hint="At least 15 characters"><Textarea id="report-text" rows={4} required minLength={15} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
    <DialogFooter className="gap-2.5"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading}>Send report</Button></DialogFooter></form></DialogContent></Dialog>;
}
