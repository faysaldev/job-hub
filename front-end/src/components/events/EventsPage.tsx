"use client";
import Link from "next/link";
import { Building2, Clock, Radio } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState } from "@/src/components/layout/workspaceUi";
import { Facts, Intro, Panel, Rows } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { dayAndTime } from "@/src/lib/events";
import { counted } from "@/src/lib/stages";
import { useGetEventsQuery, type EventRow } from "@/src/redux/features/events/eventsApi";
import JoinButton from "./JoinButton";

/** An event that is running now, on a dark panel with the companies that are there. */
function Live({ event }: { event: EventRow }) {
  const end = new Date(event.endsAt), today = end.toDateString() === new Date().toDateString(), count = event.companies.length;
  return <article className="flex flex-wrap items-center gap-x-12 gap-y-7 rounded-[calc(20px*var(--jh-corner))] bg-ink p-6 text-white sm:p-11">
    <div className="flex min-w-0 flex-[1_1_420px] flex-col items-start gap-3.5 max-sm:basis-full"><Badge variant="success"><Radio />Live now</Badge><h2 className="text-group leading-tight font-bold tracking-[-.015em] wrap-break-word sm:text-4xl">{event.title}</h2>
      <p className="text-gray-300">{today ? "Today until" : `Until ${end.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })},`} {end.toLocaleTimeString(undefined, { timeStyle: "short" })} in your time zone. {count ? `${count} ${count === 1 ? "company is at its booth" : "companies are at their booths"}.` : "Companies are opening their booths."}</p>
      <Link href={`/events/${event._id}`} aria-label={`Go in to ${event.title}`} className={buttonVariants({ variant: "outline", className: "border-transparent" })}>Go in</Link></div>
    {count > 0 && <ul aria-label="Companies" className="flex flex-[0_1_320px] flex-wrap gap-3">{event.companies.slice(0, 8).map((company) => <li key={company._id}><Link href={`/company/${company._id}`} title={company.companyName} aria-label={company.companyName}><CompanyLogo name={company.companyName || "Company"} src={company.companyLogo} className="size-16" /></Link></li>)}</ul>}</article>;
}
function Row({ event }: { event: EventRow }) {
  const start = new Date(event.startsAt), past = event.phase === "past";
  return <li className="flex flex-wrap items-center gap-4"><p className="flex w-14.5 shrink-0 flex-col items-center rounded-xl bg-brand-50 py-2 text-brand-700"><span className="text-window leading-tight font-bold">{start.getDate()}</span><span className="text-label font-bold">{start.toLocaleDateString(undefined, { month: "short" })}</span></p>
    <div className="min-w-0 flex-[1_1_240px] space-y-1.5"><h3 className="text-lg leading-snug font-bold wrap-break-word text-ink"><Link href={`/events/${event._id}`} className="hover:text-brand">{event.title}</Link></h3><Facts items={[[Clock, dayAndTime(event.startsAt, event.endsAt)], [Building2, event.companies.length ? counted(event.companies.length, "company", "companies") : !past && "Companies will be announced"]]} /></div>
    <div className="flex flex-wrap gap-2">{!past && <JoinButton event={event} remind />}<Link href={`/events/${event._id}`} aria-label={`Details of ${event.title}`} className={buttonVariants({ variant: "outline" })}>Details</Link></div></li>;
}
const heading = "text-part font-bold tracking-[-.015em] text-ink";
export default function EventsPage() {
  const { sessionChecked } = useAuth();
  const { data, isLoading, isError, refetch } = useGetEventsQuery(undefined, { skip: !sessionChecked, refetchOnMountOrArgChange: true });
  const at = (phase: EventRow["phase"]) => (data || []).filter((event) => event.phase === phase), live = at("live"), next = at("upcoming"), past = at("past");
  return <PublicPage className="bg-canvas"><Intro title="Meet employers live" text="Visit company booths, ask your questions in a text chat and see their open jobs." />
    <div className="jh-container flex flex-col gap-6 pt-10 pb-18">
      <ListState loading={isLoading || !sessionChecked} error={isError} retry={() => void refetch()} what="events" />
      {live.map((event) => <Live key={event._id} event={event} />)}
      {data && (next.length > 0 || !live.length) && <h2 className={heading}>Coming up</h2>}
      {next.length > 0 ? <Panel as="div"><Rows label="Coming events" className="*:py-5 *:first:pt-0 *:last:pb-0">{next.map((event) => <Row key={event._id} event={event} />)}</Rows></Panel>
        : data && !live.length && <EmptyState title="No events are planned right now" description="Come back later, or look at the open jobs." actionLabel="Find jobs" actionHref="/job" />}
      {past.length > 0 && <><h2 className={heading}>Past events</h2><Panel as="div"><Rows label="Past events" className="*:py-5 *:first:pt-0 *:last:pb-0">{past.map((event) => <Row key={event._id} event={event} />)}</Rows></Panel></>}
    </div></PublicPage>;
}
