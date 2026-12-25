"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import Footer from "@/src/components/common/Footer";
import Header from "@/src/components/common/Header";
import { Empty, ListState, ui } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { eventTime } from "@/src/lib/events";
import { useGetEventQuery, useJoinEventMutation, type EventDetails } from "@/src/redux/features/events/eventsApi";
import BoothChat from "./BoothChat";
import BoothForm from "./BoothForm";
import { confirmAction } from "@/src/lib/confirm";

/** The page may stay open across the start or the end. */
const useNow = () => { const [now, setNow] = useState(() => Date.now()); useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(timer); }, []); return now; };
function Join({ event }: { event: EventDetails }) {
  const { isAuthenticated, isJobSeeker } = useAuth();
  const [join, { isLoading }] = useJoinEventMutation();
  if (!isAuthenticated) return <Link href="/auth" className={ui.primary}>Sign in to join</Link>;
  if (!isJobSeeker) return null;
  return <button type="button" className={event.registered ? ui.secondary : ui.primary} disabled={isLoading} onClick={async () => {
    if (event.registered && !await confirmAction({ title: "Leave this event?", description: "You will no longer see its chats or get reminders.", confirmLabel: "Leave event" })) return;
    try { await join({ id: event._id, join: !event.registered }).unwrap(); toast.success(event.registered ? "You left the event" : Date.now() < Date.parse(event.startsAt) ? "You joined. We will remind you before it starts." : "You joined. Open a booth's chat to ask a question."); } catch (error: unknown) { toast.error(apiErrorMessage(error, "This did not work. Please try again.")); }
  }}>{event.registered ? "Leave event" : "Join event"}</button>;
}
function Details({ event }: { event: EventDetails }) {
  const { isAdmin } = useAuth(), now = useNow();
  const [chat, setChat] = useState<string>();
  const phase = now < Date.parse(event.startsAt) ? "upcoming" : now < Date.parse(event.endsAt) ? "live" : "past";
  return <><header className={`${ui.card} space-y-4 p-7`}><Link href="/events" className="text-sm font-medium text-[#456882] hover:underline">All events</Link><h1 className="text-3xl font-semibold tracking-tight text-[#163B5C]">{event.title}</h1>
    <p className="text-sm font-medium text-slate-700">{eventTime(event.startsAt, event.endsAt)}{phase === "live" ? " · live now" : phase === "past" ? " · ended" : ""}</p><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{event.description}</p>{phase !== "past" && <Join event={event} />}</header>
    {event.canOpenBooth && phase !== "past" && <BoothForm key={event.myBooth?._id || "new"} event={event} />}
    <section aria-labelledby="booths" className="space-y-4"><h2 id="booths" className={ui.h2}>Company booths</h2>{!event.booths.length && <Empty>No company has opened a booth yet.</Empty>}
      {event.booths.map((booth) => { const allowed = event.registered || booth.mine || isAdmin, name = booth.company.companyName || "Company"; return <article key={booth._id} className={`${ui.card} space-y-4`}><div className="flex items-start gap-4">{booth.company.companyLogo && <img src={booth.company.companyLogo} alt="" className="h-12 w-12 rounded-lg border border-slate-200 object-contain" />}
        <div><h3 className="font-semibold text-[#163B5C]"><Link href={`/company/${booth.company._id}`} className="hover:underline">{name}</Link></h3><p className="text-sm font-medium text-slate-800">{booth.headline}</p></div></div>
        {booth.description && <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{booth.description}</p>}
        {booth.jobs.length > 0 && <ul className="flex flex-wrap gap-2">{booth.jobs.map((job) => <li key={job._id}><Link href={`/job/${job._id}`} className={ui.secondary}>{job.title}</Link></li>)}</ul>}
        {allowed ? <><button type="button" className={ui.primary} aria-expanded={chat === booth._id} onClick={() => setChat(chat === booth._id ? undefined : booth._id)}>{chat === booth._id ? "Close chat" : "Open chat"}</button>{chat === booth._id && <BoothChat boothId={booth._id} company={name} phase={phase} />}</> : <p className="text-sm text-slate-600">Join the event to use this booth&rsquo;s chat.</p>}</article>; })}</section></>;
}
export default function EventPage({ id }: { id: string }) {
  const { sessionChecked } = useAuth();
  const { data, isLoading, isError, error, refetch } = useGetEventQuery(id, { skip: !sessionChecked, refetchOnMountOrArgChange: true, pollingInterval: 60_000 });
  const missing = isError && [400, 404].includes((error as { status?: number }).status || 0);
  return <div className="flex min-h-screen flex-col bg-[#F6F8FB]"><Header /><main id="main-content" className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-5 py-10">{missing ? <Empty>This event does not exist or was cancelled. <Link href="/events" className="underline">See all events</Link></Empty> :
    data ? <Details event={data} /> : <ListState loading={isLoading || !sessionChecked} error={isError} retry={() => void refetch()} what="this event" />}</main><Footer /></div>;
}
