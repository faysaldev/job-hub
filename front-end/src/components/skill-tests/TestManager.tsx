"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Empty, ListState, ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetManagedTestQuery, useGetManagedTestsQuery, useSetTestStatusMutation, type SkillTestSummary } from "@/src/redux/features/skillTests/skillTestsApi";
import TestEditor from "./TestEditor";
import { confirmAction } from "@/src/lib/confirm";

function EditTest({ id, onClose }: { id: string; onClose: () => void }) {
  // `currentData`, so switching tests never opens the editor with the previous one's questions.
  const { currentData, isFetching, isError, refetch } = useGetManagedTestQuery(id, { refetchOnMountOrArgChange: true });
  if (isFetching || isError || !currentData) return <ListState loading={!isError} error={isError} retry={() => void refetch()} what="this test" />;
  return <TestEditor id={id} initial={currentData} onClose={onClose} />;
}
/** Site tests for an admin, the company's own for its recruiters; the API decides which. */
export default function TestManager() {
  const { data, isLoading, isError, refetch } = useGetManagedTestsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [setStatus, { isLoading: saving }] = useSetTestStatusMutation();
  const [editing, setEditing] = useState<string>();
  const change = async (test: SkillTestSummary, status: SkillTestSummary["status"]) => {
    if (status === "archived" && !await confirmAction({ title: `Stop using "${test.title}"?`, description: "Nobody new can take it. Results and badges are kept.", confirmLabel: "Stop using it", danger: true })) return;
    try { await setStatus({ id: test._id, status }).unwrap(); toast.success(status === "published" ? "Test published" : "Test archived"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The test could not be changed")); }
  };
  return <div className="space-y-6">{editing ? editing === "new" ? <TestEditor onClose={() => setEditing(undefined)} /> : <EditTest key={editing} id={editing} onClose={() => setEditing(undefined)} /> :
    <button type="button" className={ui.primary} onClick={() => setEditing("new")}>Write a test</button>}
    <section className={ui.card} aria-labelledby="all-tests"><h2 id="all-tests" className={ui.h2}>Your tests</h2><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="tests" />
      {data && !data.length && <Empty>No tests yet.</Empty>}
      {!!data?.length && <ul className="divide-y divide-slate-100">{data.map((test) => <li key={test._id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="text-sm"><p className="font-semibold text-[#163B5C]">{test.title} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">{test.status}</span></p>
        <p className="mt-1 text-slate-600">{test.skill} · {test.questionCount} questions · {test.timeLimitMinutes} minutes · taken {test.taken || 0} {test.taken === 1 ? "time" : "times"}, {test.passed || 0} passed</p></div>
        <div className="flex gap-2"><button type="button" className={ui.secondary} disabled={!!editing} onClick={() => setEditing(test._id)}>Edit</button>{test.status === "published" ? <button type="button" className={ui.secondary} disabled={saving} onClick={() => void change(test, "archived")}>Archive</button> :
          <button type="button" className={ui.secondary} disabled={saving} onClick={() => void change(test, "published")}>Publish</button>}</div></li>)}</ul>}</section></div>;
}
