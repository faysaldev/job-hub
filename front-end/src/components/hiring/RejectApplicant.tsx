"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { DialogBar, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useUpdateATSMutation } from "@/src/redux/features/applications/applicationsApi";
import { useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";
import { useGetTemplatesQuery, type ApplicantPage } from "@/src/redux/features/hiring/hiringApi";

const REASONS = ["Another person fits better", "Too little experience", "Skills do not fit", "Pay does not fit", "Place or start does not fit", "Did not answer us", "The job is filled"];
export default function RejectApplicant({ person, onClose }: { person: ApplicantPage; onClose: () => void }) {
  const name = person.applicant?.name || "this person", first = name.split(" ")[0], { data: templates = [], isLoading } = useGetTemplatesQuery("message"), { data: stats } = useGetHeaderStatsQuery();
  const [chosen, setChosen] = useState<string | null>(null), [typed, setTyped] = useState<string | null>(null), [reason, setReason] = useState(REASONS[0]), [act, { isLoading: sending }] = useUpdateATSMutation();
  const fill = (text = "") => text.replaceAll("{{candidate_name}}", name).replaceAll("{{job_title}}", person.job_id?.title || "this job").replace(/\{\{company_name\}\}/g, (sign) => stats?.menu?.company?.name || sign);
  const template = templates.find((row) => row._id === (chosen ?? (person.interview ? "default-message-not-moving-forward-after-an-interview" : "default-message-not-moving-forward"))), message = typed ?? fill(template?.body);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await act({ applicationId: person._id, body: { action: "stage", status: "rejected", message: message.trim(), ...(reason ? { note: reason } : {}) } }).unwrap(); toast.success(`We told ${first}.`); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The message was not sent")); }
  };
  return <form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">Tell {name} it is a no</DialogTitle>
    <Field id="no-template" label="Message from your templates"><NativeSelect id="no-template" value={template?._id || ""} onChange={(event) => { setChosen(event.target.value); setTyped(null); }}><option value="">Write your own</option>{templates.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</NativeSelect></Field>
    <Field id="no-message" label="Message"><Textarea id="no-message" rows={7} required maxLength={3000} disabled={isLoading} value={message} onChange={(event) => setTyped(event.target.value)} /></Field>
    <Field id="no-reason" label="Reason, only for your team"><NativeSelect id="no-reason" value={reason} onChange={(event) => setReason(event.target.value)}>{REASONS.map((text) => <option key={text}>{text}</option>)}<option value="">No reason</option></NativeSelect></Field>
    <Notice tone="warning">{first} gets this message at once. You can still move {first} back later.</Notice>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button variant="danger" loading={sending} disabled={!message.trim()}>Send and close</Button></DialogBar></form>;
}
