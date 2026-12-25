"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ClipboardCheck, Send } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { STAGE_STEPS } from "@/src/components/common/StageLine";
import { groupOf } from "@/src/components/common/StageCounts";
import { Who, textLink } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { counted } from "@/src/lib/stages";
import { useBulkApplicationsMutation, useGetATSApplicationsQuery, type BulkStage } from "@/src/redux/features/hiring/hiringApi";
import { useGetManagedTestsQuery, useSendTestMutation } from "@/src/redux/features/skillTests/skillTestsApi";
import MessageField from "./MessageField";

const MOVES: Array<[BulkStage | "", string]> = [["", "Leave them where they are"], ["under_review", "Move to Read"], ["shortlisted", "Put on the shortlist"], ["interview", "Move to Interview"], ["rejected", "Not selected"]];
interface Person { id: string; name: string }
/** The same message or test for one person, or for several at once. */
export default function SendMany({ what, person, jobId, testId, onClose }: { what: "message" | "test"; person?: Person; jobId?: string; testId?: string; onClose: () => void }) {
  const { data, isLoading } = useGetATSApplicationsQuery({ limit: 50, status: what === "test" ? "applied,under_review,shortlisted,interview" : "applied,under_review,shortlisted,interview,offer", ...(jobId ? { jobId } : {}) }, { skip: !!person });
  const { data: tests } = useGetManagedTestsQuery(undefined, { skip: what !== "test" }), online = tests?.tests.filter((test) => test.status === "published") || [];
  const [picked, setPicked] = useState<string[]>(person ? [person.id] : []), [text, setText] = useState(""), [status, setStatus] = useState<BulkStage | "">(""), [asked, setAsked] = useState(testId || ""), [failed, setFailed] = useState<Array<{ name: string; error: string }>>([]);
  const [bulk, { isLoading: writing }] = useBulkApplicationsMutation(), [sendTest, { isLoading: sending }] = useSendTestMutation(), busy = writing || sending;
  const people: Array<Person & { note?: string; image?: string }> = person ? [person] : (data?.data || []).map((row) => ({ id: row._id, name: row.applicant?.name || "Candidate", image: row.applicant?.image, note: `${row.job_id?.title}, ${STAGE_STEPS[groupOf(row.status)]?.toLowerCase()}` })), test = asked || online[0]?._id || "";
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setFailed([]);
    if (what === "message" && status === "rejected" && !await confirmAction({ title: `Tell ${counted(picked.length, "person", "people")} it is a no?`, description: text.trim() ? "They get your message at once." : "They get a standard message, because you wrote none.", confirmLabel: "Send and close", danger: true })) return;
    try {
      const result = what === "test" ? await sendTest({ id: test, applicationIds: picked }).unwrap() : (await bulk({ ids: picked, ...(status ? { status } : {}), ...(text.trim() ? { message: text.trim() } : {}) }).unwrap()).data;
      if (result.succeeded) toast.success(what === "test" ? `Test sent to ${counted(result.succeeded, "person", "people")}` : `Done for ${counted(result.succeeded, "person", "people")}`);
      const missed = result.results.filter((row) => !row.ok);
      if (!missed.length) { onClose(); return; }
      setFailed(missed.map((row) => ({ name: people.find((item) => item.id === row.id)?.name || "Candidate", error: row.error || "Not sent" }))); setPicked(missed.map((row) => row.id));
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "This was not sent")); }
  };
  const none = what === "test" && !!tests && !online.length;
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-155 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">{what === "test" ? `Send a test${person ? ` to ${person.name}` : ""}` : "Message several people"}</DialogTitle>
    {none ? <p className="text-field text-ink-soft">You have no test online. <Link href="/recruiter/tests" className={textLink}>Write a test</Link></p> : <>
      {what === "test" && <Field id="send-test" label="Which test"><NativeSelect id="send-test" value={test} onChange={(event) => setAsked(event.target.value)}>{online.map((row) => <option key={row._id} value={row._id}>{row.title}, {row.timeLimitMinutes} minutes</option>)}</NativeSelect></Field>}
      {!person && <fieldset className="min-w-0"><legend className="flex w-full items-center justify-between gap-3 pb-1.5 text-sm font-bold text-ink">Who gets it<button type="button" className={`cursor-pointer text-sm ${textLink}`} onClick={() => setPicked(picked.length === people.length ? [] : people.map((row) => row.id))}>{picked.length === people.length && people.length ? "Nobody" : "Everyone here"}</button></legend>
        {isLoading ? <p className="text-field text-ink-soft">Loading people…</p> : !people.length ? <p className="text-field text-ink-soft">Nobody can get this right now.</p> : <ul className="max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line px-4">{people.map((row) => <li key={row.id}><label className="flex cursor-pointer items-center gap-3 py-2.5"><Checkbox checked={picked.includes(row.id)} onCheckedChange={(on) => setPicked(on === true ? [...picked, row.id] : picked.filter((id) => id !== row.id))} /><Who small className="flex-1" picture={<Avatar name={row.name} src={row.image} className="size-9" />} name={row.name} note={row.note} /></label></li>)}</ul>}</fieldset>}
      {what === "message" && <><MessageField id="many-message" value={text} onChange={setText} withTemplates /><Field id="many-move" label="And then"><NativeSelect id="many-move" value={status} onChange={(event) => setStatus(event.target.value as BulkStage | "")}>{MOVES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
        <Notice>{status === "rejected" ? "The message is emailed and shown with their application." : "Everyone gets their own message, in the chat and by email."}</Notice></>}
      {failed.length > 0 && <Notice tone="error"><ul className="space-y-1">{failed.map((row, index) => <li key={index}><strong>{row.name}:</strong> {row.error}</li>)}</ul></Notice>}</>}
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>{none ? "Close" : "Cancel"}</Button>{!none && <Button loading={busy} disabled={!picked.length || (what === "test" ? !test : !text.trim() && !status)}>{!busy && (what === "test" ? <ClipboardCheck /> : <Send />)}{person ? "Send test" : `Send to ${counted(picked.length, "person", "people")}`}</Button>}</DialogBar></form></DialogContent></Dialog>;
}
