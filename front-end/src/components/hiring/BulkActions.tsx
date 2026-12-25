"use client";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useBulkApplicationsMutation, type BulkStage } from "@/src/redux/features/hiring/hiringApi";
import MessageField from "./MessageField";
import SendTest from "@/src/components/skill-tests/SendTest";
import { confirmAction } from "@/src/lib/confirm";

const stages: Array<{ value: BulkStage | ""; label: string }> = [{ value: "", label: "Keep current stage" }, { value: "under_review", label: "Move to screening" },
  { value: "shortlisted", label: "Shortlist" }, { value: "interview", label: "Move to interview" }, { value: "rejected", label: "Reject" }];

/** `onDone` receives the applications that still need attention, so they stay selected. */
export default function BulkActions({ selected, onDone }: { selected: Array<{ id: string; name: string }>; onDone: (failedIds: string[]) => void }) {
  const [status, setStatus] = useState<BulkStage | "">("");
  const [message, setMessage] = useState("");
  const [failures, setFailures] = useState<Array<{ name: string; error: string }>>([]);
  const [run, { isLoading }] = useBulkApplicationsMutation();
  const count = selected.length, people = `${count} candidate${count === 1 ? "" : "s"}`;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "rejected" && !await confirmAction({ title: `Reject ${people}?`, description: `This cannot be undone.${message.trim() ? "" : " They will get a standard email, because you wrote no message."}`, confirmLabel: "Reject", danger: true })) return;
    setFailures([]);
    try {
      const { data } = await run({ ids: selected.map((row) => row.id), ...(status ? { status } : {}), ...(message.trim() ? { message: message.trim() } : {}) }).unwrap();
      const failed = data.results.filter((row) => !row.ok);
      setFailures(failed.map((row) => ({ name: selected.find((item) => item.id === row.id)?.name || "Candidate", error: row.error || "Not updated" })));
      if (data.succeeded) toast.success(`${data.succeeded} candidate${data.succeeded === 1 ? "" : "s"} updated`);
      if (failed.length) toast.warning(`${failed.length} not fully updated. See the list for reasons.`);
      else { setMessage(""); setStatus(""); }
      onDone(failed.map((row) => row.id));
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to update these applications")); }
  };
  if (!count && !failures.length) return null;
  return <section aria-label="Actions for selected applicants" className="rounded-2xl border border-line bg-white shadow-sm p-5">
    {count > 0 && <form onSubmit={submit} className="space-y-4">
      <h2 className="font-semibold text-ink">{people} selected</h2>
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <label className="text-sm font-medium text-ink">Stage
          <NativeSelect className="mt-1" value={status} onChange={(event) => setStatus(event.target.value as BulkStage | "")}>
            {stages.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}</NativeSelect></label>
        <MessageField id="bulk-message" value={message} onChange={setMessage} withTemplates />
      </div>
      <p className="text-xs text-ink-soft">{status === "rejected" ? "The message is emailed and shown with their application." : "The message is sent to each candidate separately, in chat and by email. Leave it empty to only change the stage."}</p>
      <Button disabled={isLoading || (!status && !message.trim())}>
        {isLoading ? "Working…" : status === "rejected" ? `Reject ${people}` : `Apply to ${people}`}</Button>
    </form>}
    {count > 0 && <div className="mt-5 border-t border-line pt-4"><SendTest people={selected} /></div>}
    {failures.length > 0 && <div role="alert" className={`rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 ${count ? "mt-4" : ""}`}>
      <ul className="space-y-1">{failures.map((row, index) => <li key={index}><strong>{row.name}:</strong> {row.error}</li>)}</ul></div>}
  </section>;
}
