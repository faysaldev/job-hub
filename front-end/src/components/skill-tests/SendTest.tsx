"use client";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetManagedTestsQuery, useSendTestMutation } from "@/src/redux/features/skillTests/skillTestsApi";
/** One applicant or many: the same choice, the same button. */
export default function SendTest({ people }: { people: Array<{ id: string; name: string }> }) {
  const { data } = useGetManagedTestsQuery();
  const [testId, setTestId] = useState("");
  const [failures, setFailures] = useState<string[]>([]);
  const [send, { isLoading }] = useSendTestMutation();
  const published = (data || []).filter((test) => test.status === "published");
  const submit = async () => {
    setFailures([]);
    try {
      const result = await send({ id: testId, applicationIds: people.map((row) => row.id) }).unwrap();
      if (result.succeeded) toast.success(`Test sent to ${result.succeeded} ${result.succeeded === 1 ? "candidate" : "candidates"}`);
      setFailures(result.results.filter((row) => !row.ok).map((row) => `${people.find((item) => item.id === row.id)?.name || "Candidate"}: ${row.error || "Not sent"}`));
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The test could not be sent")); }
  };
  if (data && !published.length) return <p className="text-sm text-ink-soft"><Link href="/recruiter/tests" className="font-medium text-ink underline">Write and publish a skill test</Link> to send it from here.</p>;
  return <div><div className="flex flex-wrap items-end gap-2"><label className="min-w-48 flex-1 text-sm font-medium text-ink">Skill test<NativeSelect className="mt-1.5" value={testId} onChange={(event) => setTestId(event.target.value)}><option value="">Choose a test</option>{published.map((test) => <option key={test._id} value={test._id}>{test.title}</option>)}</NativeSelect></label>
    <Button variant="outline" type="button" disabled={!testId || isLoading || !people.length} onClick={() => void submit()}>{isLoading ? "Sending…" : "Send test"}</Button></div>
    {failures.length > 0 && <ul role="alert" className="mt-3 space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{failures.map((text, index) => <li key={index}>{text}</li>)}</ul>}</div>;
}
