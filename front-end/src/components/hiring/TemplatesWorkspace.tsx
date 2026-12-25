"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { cn } from "@/lib/utils";
import { useDeleteTemplateMutation, useGetTemplatesQuery, useSaveTemplateMutation, type HiringTemplate } from "@/src/redux/features/hiring/hiringApi";
import MessageField from "./MessageField";

type Draft = { id?: string; name: string; body: string };
const WORDS: Record<string, string> = { candidate_name: "name", job_title: "job title", company_name: "company" };
/** The text with the words we fill in shown as such. */
const Preview = ({ body }: { body: string }) => <p className="rounded-xl bg-gray-100 p-4.5 text-field leading-[1.9] whitespace-pre-wrap wrap-break-word text-ink">{body.split(/(\{\{\w+\}\})/).map((part, index) => { const word = WORDS[part.slice(2, -2)]; return word && part.startsWith("{{") ? <Badge key={index} variant="brand">{word}</Badge> : part; })}</p>;

function EditTemplate({ start, onClose, onSaved }: { start: Draft; onClose: () => void; onSaved: (id: string) => void }) {
  const [draft, setDraft] = useState(start), [save, { isLoading }] = useSaveTemplateMutation();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { const { data } = await save({ id: draft.id, kind: "message", name: draft.name.trim(), body: draft.body }).unwrap(); toast.success("Template saved"); onSaved(data._id); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The template was not saved")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-155 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">{draft.id ? "Edit template" : "New template"}</DialogTitle>
    <Field id="template-name" label="Name"><Input id="template-name" required maxLength={80} placeholder="Welcome to the team" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
    <MessageField id="template-body" required value={draft.body} onChange={(body) => setDraft({ ...draft, body })} /><DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading}>Save template</Button></DialogBar></form></DialogContent></Dialog>;
}
export default function TemplatesWorkspace() {
  const { data: templates = [], isLoading, isError, refetch } = useGetTemplatesQuery(), [remove, { isLoading: removing }] = useDeleteTemplateMutation(), [draft, setDraft] = useState<Draft | null>(null), [chosen, setChosen] = useState<string>();
  const messages = templates.filter((row) => row.kind === "message"), jobs = templates.filter((row) => row.kind === "job"), shown = messages.find((row) => row._id === chosen) || messages[0];
  const drop = async (row: HiringTemplate) => {
    if (!await confirmAction({ title: `Delete "${row.name}"?`, description: "Nobody in your team can use it any more.", confirmLabel: "Delete", danger: true })) return;
    try { await remove(row._id).unwrap(); toast.success("Template deleted"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The template was not deleted")); }
  };
  const posts = <Panel title="Job posts" note="To add your own, fill in a job and save it as a template."><ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">{jobs.map((row) => <li key={row._id} className="flex items-center justify-between gap-3"><span className="min-w-0 text-sm font-bold wrap-break-word text-ink">{row.name}</span>
    <span className="flex shrink-0 gap-2">{!row.builtIn && <Button variant="outline" size="icon" disabled={removing} aria-label={`Delete ${row.name}`} onClick={() => void drop(row)}><Trash2 /></Button>}<Button asChild variant="outline"><Link href={`/recruiter/create-job?template=${encodeURIComponent(row._id)}`} aria-label={`Use ${row.name}`}>Use</Link></Button></span></li>)}</ul></Panel>;
  return <RecruiterLayout><div className="flex flex-col gap-6">
    <PageHeader title="Templates" action={<Button onClick={() => setDraft({ name: "", body: "" })}><Plus />New template</Button>}>Messages and job posts your whole team can use again.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="templates" />
    {!isLoading && !isError && <Tabs defaultValue="messages" className="gap-6"><TabsList aria-label="Kind of template"><TabsTrigger value="messages">Messages {messages.length}</TabsTrigger><TabsTrigger value="jobs">Job posts {jobs.length}</TabsTrigger></TabsList>
      <TabsContent value="messages" className="flex flex-col gap-6"><div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_420px]">
        <Panel title="Messages"><ul className="flex flex-col gap-1.5">{messages.map((row) => <li key={row._id}><button type="button" aria-current={row._id === shown?._id} onClick={() => setChosen(row._id)} className={cn("flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-4 text-left text-field font-bold", row._id === shown?._id ? "bg-brand-100 text-brand-700" : "text-ink hover:bg-gray-100")}><span className="min-w-0 wrap-break-word">{row.name}</span><Badge variant={row.builtIn ? "secondary" : "brand"}>{row.builtIn ? "Ready made" : "Yours"}</Badge></button></li>)}</ul></Panel>
        {shown && <Panel title={shown.name} action={shown.builtIn ? <Button variant="outline" onClick={() => setDraft({ name: `${shown.name}, ours`, body: shown.body || "" })}><Copy />Copy and edit</Button> : <span className="flex gap-2"><Button variant="outline" onClick={() => setDraft({ id: shown._id, name: shown.name, body: shown.body || "" })}><Pencil />Edit</Button><Button variant="outline" size="icon" disabled={removing} aria-label={`Delete ${shown.name}`} onClick={() => void drop(shown)}><Trash2 /></Button></span>}>
          <Preview body={shown.body || ""} /><p className="text-note text-ink-soft">The coloured words fill in by themselves for each person.</p></Panel>}</div>{posts}</TabsContent>
      <TabsContent value="jobs">{posts}</TabsContent></Tabs>}
    {draft && <EditTemplate start={draft} onClose={() => setDraft(null)} onSaved={setChosen} />}
  </div></RecruiterLayout>;
}
