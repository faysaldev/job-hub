"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Store } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import DetailHeader, { DetailCard, Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { counted } from "@/src/lib/stages";
import Footer from "@/src/components/common/Footer";
import Header from "@/src/components/common/Header";
import { ListState } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { signInPath } from "@/src/lib/signIn";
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
  if (!isAuthenticated) return <Button asChild size="lg"><Link href={signInPath(`/events/${event._id}`)}>Sign in to join</Link></Button>;
  if (!isJobSeeker) return null;
  return <Button type="button" size="lg" variant={event.registered ? "outline" : "default"} loading={isLoading} onClick={async () => {
    if (event.registered && !await confirmAction({ title: "Leave this event?", description: "You will no longer see its chats or get reminders.", confirmLabel: "Leave event" })) return;
    try { await join({ id: event._id, join: !event.registered }).unwrap(); toast.success(event.registered ? "You left the event" : Date.now() < Date.parse(event.startsAt) ? "You joined. We will remind you before it starts." : "You joined. Open a booth's chat to ask a question."); } catch (error: unknown) { toast.error(apiErrorMessage(error, "This did not work. Please try again.")); }
  }}>{event.registered ? "Leave event" : "Join event"}</Button>;
}
function Details({ event }: { event: EventDetails }) {
  const { isAdmin } = useAuth(), now = useNow();
  const [chat, setChat] = useState<string>();
  const phase = now < Date.parse(event.startsAt) ? "upcoming" : now < Date.parse(event.endsAt) ? "live" : "past";
  return <><DetailHeader back={{ href: "/events", label: "All events" }} title={event.title} actions={phase !== "past" && <Join event={event} />}
    picture={<span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand"><CalendarDays aria-hidden="true" className="size-7" /></span>}
    badges={phase === "live" ? <Badge variant="success">Live now</Badge> : phase === "past" ? <Badge variant="secondary">Ended</Badge> : undefined}
    facts={<><Fact icon={Clock}>{eventTime(event.startsAt, event.endsAt)}</Fact><Fact icon={Store}>{counted(event.booths.length, "booth")}</Fact></>} />
    <div className="jh-container max-w-5xl space-y-6 py-10">
      <DetailCard title="About this event"><p className="leading-7 whitespace-pre-wrap text-ink-soft">{event.description}</p></DetailCard>
      {event.canOpenBooth && phase !== "past" && <BoothForm key={event.myBooth?._id || "new"} event={event} />}
      <section aria-labelledby="booths" className="space-y-4"><h2 id="booths" className="text-2xl font-semibold tracking-tight text-ink">Company booths</h2>{!event.booths.length && <EmptyState icon={<Store size={22} aria-hidden="true" />} title="No booths yet" description="Companies can open one until the event ends." />}
        {event.booths.map((booth) => { const allowed = event.registered || booth.mine || isAdmin, name = booth.company.companyName || "Company", open = chat === booth._id; return (
          <DetailCard key={booth._id}><div className="flex items-start gap-4"><CompanyLogo name={name} src={booth.company.companyLogo} /><div className="min-w-0"><h3 className="font-semibold text-ink"><Link href={`/company/${booth.company._id}`} className="hover:underline">{name}</Link></h3><p className="text-sm text-ink-soft">{booth.headline}</p></div></div>
            {booth.description && <p className="mt-4 text-sm leading-6 whitespace-pre-wrap text-ink-soft">{booth.description}</p>}
            {booth.jobs.length > 0 && <ul aria-label={`Jobs at ${name}`} className="mt-4 flex flex-wrap gap-2">{booth.jobs.map((job) => <li key={job._id}><Button asChild size="sm" variant="outline"><Link href={`/job/${job._id}`}>{job.title}</Link></Button></li>)}</ul>}
            <div className="mt-5">{allowed ? <><Button type="button" aria-expanded={open} variant={open ? "outline" : "default"} onClick={() => setChat(open ? undefined : booth._id)}>{open ? "Close chat" : "Open chat"}</Button>{open && <div className="mt-5"><BoothChat boothId={booth._id} company={name} phase={phase} /></div>}</>
              : <p className="text-sm text-ink-soft">Join the event to use this booth&rsquo;s chat.</p>}</div></DetailCard>); })}</section>
    </div></>;
}
export default function EventPage({ id }: { id: string }) {
  const { sessionChecked } = useAuth();
  const { data, isLoading, isError, error, refetch } = useGetEventQuery(id, { skip: !sessionChecked, refetchOnMountOrArgChange: true, pollingInterval: 60_000 });
  const missing = isError && [400, 404].includes((error as { status?: number }).status || 0);
  return <div className="flex min-h-screen flex-col bg-canvas"><Header /><main id="main-content" className="flex-1">{data && !missing ? <Details event={data} />
    : <div className="jh-container py-16">{missing ? <EmptyState title="This event is not available" description="It was cancelled, or the address is wrong." actionLabel="See all events" actionHref="/events" /> : <ListState loading={isLoading || !sessionChecked} error={isError} retry={() => void refetch()} what="this event" />}</div>}</main><Footer /></div>;
}
