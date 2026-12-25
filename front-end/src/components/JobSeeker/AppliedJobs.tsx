"use client";
import { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import ApplicationRow from "@/src/components/applications/ApplicationRow";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState } from "@/src/components/layout/workspaceUi";
import { Panel, Rows } from "@/src/components/public/blocks";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { isClosed } from "@/src/lib/applicationStory";
import { useGetUserApplicationsQuery, type OwnApplication } from "@/src/redux/features/applications/applicationsApi";
import { useGetMyInterviewsQuery } from "@/src/redux/features/interviews/interviewsApi";
import { useGetInterviewInvitesQuery } from "@/src/redux/features/interviews/invitesApi";

const VIEWS = { active: "Active", offers: "Offers", closed: "Closed", all: "All" };
type View = keyof typeof VIEWS;
const inView = (row: OwnApplication, view: View) => view === "all" || (view === "closed" ? isClosed(row) : view === "offers" ? !isClosed(row) && row.status === "offer" : !isClosed(row));

export default function AppliedJobs() {
  const { data, isLoading, isError, refetch } = useGetUserApplicationsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: invites } = useGetInterviewInvitesQuery(), { data: interviews } = useGetMyInterviewsQuery({ role: "interviewee" });
  const [view, setView] = useState<View>("active");
  const rows = useMemo(() => {
    const choose = new Set((invites || []).filter((row) => row.status === "open").map((row) => row.application_id));
    const meeting = new Map((interviews || []).filter((row) => row.status === "scheduled").map((row) => { const { application_id: id, startAt, date } = row as unknown as { application_id?: { _id: string } | string; startAt?: string; date: string }; return [typeof id === "string" ? id : id?._id, startAt || date]; }));
    return (data || []).map((row) => ({ ...row, chooseTime: choose.has(row._id), interviewAt: meeting.get(row._id) }));
  }, [data, invites, interviews]);

  if (isLoading || isError) return <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your applications" />;
  if (!rows.length) return <EmptyState icon={<FileText size={22} aria-hidden="true" />} title="No applications yet" description="When you apply for a job, you can follow it here." actionLabel="Find jobs" actionHref="/job" />;
  const shown = rows.filter((row) => inView(row, view)), open = shown.filter((row) => !isClosed(row));
  // The first view ends with what has closed, so that nothing seems to have disappeared.
  const closed = (view === "active" ? rows : shown).filter(isClosed);
  return <>
    <Tabs value={view} onValueChange={(value) => setView(value as View)}><TabsList aria-label="Which applications to show">{(Object.keys(VIEWS) as View[]).map((name) =>
      <TabsTrigger key={name} value={name}>{VIEWS[name]} {rows.filter((row) => inView(row, name)).length}</TabsTrigger>)}</TabsList></Tabs>
    {open.length > 0 && <Panel><Rows label="Open applications" className="*:py-5.5">{open.map((row) => <li key={row._id}><ApplicationRow row={row} /></li>)}</Rows></Panel>}
    {!open.length && view !== "closed" && <Panel><p className="text-field text-ink-soft">{view === "offers" ? "No offers yet. They appear here as soon as an employer sends one." : "You have no open applications."}</p></Panel>}
    {closed.length > 0 ? <Panel title="Closed"><Rows className="*:py-5.5">{closed.map((row) => <li key={row._id}><ApplicationRow row={row} /></li>)}</Rows></Panel>
      : view === "closed" && <Panel><p className="text-field text-ink-soft">No application has closed.</p></Panel>}
  </>;
}
