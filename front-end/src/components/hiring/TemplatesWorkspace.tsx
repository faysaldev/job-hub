"use client";
import { Notice } from "@/src/components/ui/notice";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { ui, PageHeader } from "@/src/components/layout/workspaceUi";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { useDeleteTemplateMutation, useGetTemplatesQuery, useSaveTemplateMutation, type HiringTemplate } from "@/src/redux/features/hiring/hiringApi";
import MessageField from "./MessageField";

const primary = ui.primary;
const secondary = ui.secondary;
const card = ui.card;
type Draft = { id?: string; name: string; body: string };

export default function TemplatesWorkspace() {
  const { data: templates = [], isLoading, isError, refetch } = useGetTemplatesQuery();
  const [save, { isLoading: saving }] = useSaveTemplateMutation();
  const [remove, { isLoading: removing }] = useDeleteTemplateMutation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!draft) return;
    try { await save({ id: draft.id, kind: "message", name: draft.name, body: draft.body }).unwrap(); toast.success("Template saved"); setDraft(null); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "Unable to save the template")); }
  };
  const drop = async (row: HiringTemplate) => {
    if (!await confirmAction({ title: `Delete "${row.name}"?`, description: "Your whole hiring team will lose this template.", confirmLabel: "Delete", danger: true })) return;
    try { await remove(row._id).unwrap(); if (draft?.id === row._id) setDraft(null); toast.success("Template deleted"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to delete the template")); }
  };
  const rows = (kind: HiringTemplate["kind"]) => templates.filter((row) => row.kind === kind);
  const badge = (row: HiringTemplate) => row.builtIn && <span className="ml-2 rounded-full bg-canvas px-2 py-0.5 text-xs font-normal text-ink-soft">Ready-made</span>;
  return <RecruiterLayout><div className="max-w-5xl space-y-6 pb-12">
    <PageHeader kicker="Hiring" title="Templates">Messages and job posts your whole hiring team can use again.</PageHeader>
    {isLoading && <div className="h-40 jh-skeleton rounded-2xl" aria-label="Loading templates" />}
    {isError && <Notice tone="error">Could not load templates. <button className="underline" onClick={() => refetch()}>Retry</button></Notice>}
    {!isLoading && !isError && <>
      <section className={card} aria-labelledby="message-templates">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="message-templates" className="text-lg font-semibold text-ink">Messages</h2>
          <p className="text-sm text-ink-soft">Use them from the applicants page.</p></div>
          <button className={primary} onClick={() => setDraft({ name: "", body: "" })}>New message template</button></div>
        {draft && <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg border border-line bg-canvas p-4">
          <label className="block text-sm font-medium text-ink">Name<Input className="mt-1" autoFocus required maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            /></label>
          <MessageField id="template-body" required value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
          <div className="flex gap-2"><button className={primary} disabled={saving}>{saving ? "Saving…" : "Save template"}</button>
            <Button variant="outline" type="button" onClick={() => setDraft(null)}>Cancel</Button></div></form>}
        <ul className="mt-4 divide-y divide-line">{rows("message").map((row) => <li key={row._id} className="flex flex-wrap items-start justify-between gap-3 py-3">
          <div className="min-w-0 flex-1"><p className="font-medium text-ink">{row.name}{badge(row)}</p><p className="mt-1 line-clamp-2 text-sm text-ink-soft">{row.body}</p></div>
          <div className="flex gap-2">{row.builtIn ? <Button variant="outline" onClick={() => setDraft({ name: `${row.name} (ours)`, body: row.body || "" })}>Copy and edit</Button> : <>
            <Button variant="outline" onClick={() => setDraft({ id: row._id, name: row.name, body: row.body || "" })}>Edit</Button>
            <Button variant="outline" disabled={removing} onClick={() => void drop(row)}>Delete</Button></>}</div></li>)}</ul>
      </section>
      <section className={card} aria-labelledby="job-templates"><h2 id="job-templates" className="text-lg font-semibold text-ink">Job posts</h2>
        <p className="text-sm text-ink-soft">To add your own, fill in a job and choose &ldquo;Save as template&rdquo;.</p>
        <ul className="mt-4 divide-y divide-line">{rows("job").map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="font-medium text-ink">{row.name}{badge(row)}</p>
          <div className="flex gap-2"><Link className={secondary} href={`/recruiter/create-job?template=${encodeURIComponent(row._id)}`}>Use</Link>
            {!row.builtIn && <Button variant="outline" disabled={removing} onClick={() => void drop(row)}>Delete</Button>}</div></li>)}</ul>
      </section></>}
  </div></RecruiterLayout>;
}
