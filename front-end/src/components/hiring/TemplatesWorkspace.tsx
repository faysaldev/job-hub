"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { useDeleteTemplateMutation, useGetTemplatesQuery, useSaveTemplateMutation, type HiringTemplate } from "@/src/redux/features/hiring/hiringApi";
import MessageField from "./MessageField";

const primary = "rounded-lg bg-[#163B5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315c7b] disabled:opacity-50";
const secondary = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-[#163B5C] hover:bg-slate-50 disabled:opacity-50";
const card = "rounded-xl border border-[#d9e3ea] bg-white p-5";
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
  const badge = (row: HiringTemplate) => row.builtIn && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">Ready-made</span>;
  return <RecruiterLayout><div className="mx-auto max-w-5xl space-y-6 pb-12">
    <header><p className="text-xs font-bold uppercase tracking-widest text-[#456882]">Hiring workspace</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#163B5C]">Templates</h1>
      <p className="mt-2 text-sm text-slate-600">Reusable messages and job posts, shared by your hiring team.</p></header>
    {isLoading && <div className="h-40 animate-pulse rounded-xl bg-slate-100" aria-label="Loading templates" />}
    {isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm">Could not load templates. <button className="underline" onClick={() => refetch()}>Retry</button></div>}
    {!isLoading && !isError && <>
      <section className={card} aria-labelledby="message-templates">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="message-templates" className="text-lg font-semibold text-[#163B5C]">Messages</h2>
          <p className="text-sm text-slate-500">Use them from the applicants page.</p></div>
          <button className={primary} onClick={() => setDraft({ name: "", body: "" })}>New message template</button></div>
        {draft && <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <label className="block text-sm font-medium text-slate-700">Name<input autoFocus required maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
          <MessageField id="template-body" required value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
          <div className="flex gap-2"><button className={primary} disabled={saving}>{saving ? "Saving…" : "Save template"}</button>
            <button type="button" className={secondary} onClick={() => setDraft(null)}>Cancel</button></div></form>}
        <ul className="mt-4 divide-y divide-slate-100">{rows("message").map((row) => <li key={row._id} className="flex flex-wrap items-start justify-between gap-3 py-3">
          <div className="min-w-0 flex-1"><p className="font-medium text-slate-800">{row.name}{badge(row)}</p><p className="mt-1 line-clamp-2 text-sm text-slate-500">{row.body}</p></div>
          <div className="flex gap-2">{row.builtIn ? <button className={secondary} onClick={() => setDraft({ name: `${row.name} (ours)`, body: row.body || "" })}>Copy and edit</button> : <>
            <button className={secondary} onClick={() => setDraft({ id: row._id, name: row.name, body: row.body || "" })}>Edit</button>
            <button className={secondary} disabled={removing} onClick={() => void drop(row)}>Delete</button></>}</div></li>)}</ul>
      </section>
      <section className={card} aria-labelledby="job-templates"><h2 id="job-templates" className="text-lg font-semibold text-[#163B5C]">Job posts</h2>
        <p className="text-sm text-slate-500">To add your own, fill in a job and choose &ldquo;Save as template&rdquo;.</p>
        <ul className="mt-4 divide-y divide-slate-100">{rows("job").map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="font-medium text-slate-800">{row.name}{badge(row)}</p>
          <div className="flex gap-2"><Link className={secondary} href={`/recruiter/create-job?template=${encodeURIComponent(row._id)}`}>Use</Link>
            {!row.builtIn && <button className={secondary} disabled={removing} onClick={() => void drop(row)}>Delete</button>}</div></li>)}</ul>
      </section></>}
  </div></RecruiterLayout>;
}
