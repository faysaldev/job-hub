"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { useGetManagedTestsQuery } from "@/src/redux/features/skillTests/skillTestsApi";
import { TEST_LOOK, TestMenu } from "./TestManager";

export default function AdminTests() {
  const { data, isLoading, isError, refetch } = useGetManagedTestsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <div className="flex flex-col gap-6"><PageHeader title="Skill tests" action={<Button asChild><Link href="/admin/tests/new"><Plus />Write a test</Link></Button>}>Any job seeker can take these. Passing puts a badge on the profile.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="tests" />
    {data && (data.tests.length ? <Table label="Skill tests" className="min-w-215"><thead><tr><TableHead className="w-[38%]">Test</TableHead><TableHead className="text-right">Questions</TableHead><TableHead className="text-right">Taken</TableHead><TableHead className="text-right">Passed</TableHead><TableHead>State</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></tr></thead>
      <tbody>{[...data.tests].sort((a, b) => Number(b.status === "published") - Number(a.status === "published") || (b.taken || 0) - (a.taken || 0)).map((test) => { const [word, look] = TEST_LOOK[test.status], taken = test.taken || 0; return <TableRow key={test._id}><TableCell><p className="text-field leading-snug font-bold wrap-break-word">{test.title}</p><p className="line-clamp-1 text-note text-ink-soft">{test.description || test.skill}</p></TableCell>
        <TableCell className="text-right tabular-nums">{test.questionCount}</TableCell><TableCell className="text-right tabular-nums">{taken.toLocaleString("en-US")}</TableCell><TableCell className="text-right tabular-nums">{taken > 0 && `${Math.round((test.passed || 0) / taken * 100)}%`}</TableCell><TableCell><Badge variant={look}>{word}</Badge></TableCell>
        <TableCell><div className="flex justify-end gap-2"><Button asChild variant="outline"><Link href={`/admin/tests/${test._id}`} aria-label={`Edit ${test.title}`}>Edit</Link></Button><TestMenu test={test} /></div></TableCell></TableRow>; })}</tbody></Table> : <div className="rounded-2xl border border-line bg-white p-6 text-field text-ink-soft shadow-sm">No tests yet. Write the first one.</div>)}</div>;
}
