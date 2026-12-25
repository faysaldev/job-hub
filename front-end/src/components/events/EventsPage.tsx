"use client";
import Link from "next/link";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import { Empty, ListState, ui } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { eventTime } from "@/src/lib/events";
import { useGetEventsQuery, type EventRow } from "@/src/redux/features/events/eventsApi";

function Card({ event }: { event: EventRow }) {
  return <li className={`${ui.card} flex flex-wrap items-center justify-between gap-4`}><div className="min-w-0 flex-1"><h3 className="text-lg font-semibold text-ink"><Link href={`/events/${event._id}`} className="hover:underline">{event.title}</Link>
    {event.phase === "live" && <span className="ml-2 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">Live now</span>}{event.registered && <span className="ml-2 rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-900">You joined</span>}</h3>
    <p className="mt-1 text-sm text-gray-700">{eventTime(event.startsAt, event.endsAt)}</p><p className="mt-1 text-sm text-gray-600">{event.companies.length ? `${event.companies.slice(0, 4).join(", ")}${event.companies.length > 4 ? ` and ${event.companies.length - 4} more` : ""}` : "Companies will be announced"}</p></div>
    <Link href={`/events/${event._id}`} className={ui.secondary} aria-label={`Open ${event.title}`}>{event.phase === "live" ? "Go in" : "Details"}</Link></li>;
}
export default function EventsPage() {
  const { sessionChecked } = useAuth();
  const { data, isLoading, isError, refetch } = useGetEventsQuery(undefined, { skip: !sessionChecked, refetchOnMountOrArgChange: true });
  const next = (data || []).filter((event) => event.phase !== "past"), past = (data || []).filter((event) => event.phase === "past");
  return <PublicPage className="bg-canvas"><PageHero title={<>Meet employers <Mark>live</Mark></>}>Visit company booths, ask your questions in a text chat and see their open jobs. Times are in your own time zone.</PageHero><div className="jh-container max-w-5xl! space-y-8 pb-20">
    <ListState loading={isLoading || !sessionChecked} error={isError} retry={() => void refetch()} what="events" />{data && !next.length && <Empty>No events are planned right now.</Empty>}
    {next.length > 0 && <ul className="space-y-4">{next.map((event) => <Card key={event._id} event={event} />)}</ul>}
    {past.length > 0 && <section aria-labelledby="past-events"><h2 id="past-events" className={`${ui.h2} mb-4`}>Past events</h2><ul className="space-y-4">{past.map((event) => <Card key={event._id} event={event} />)}</ul></section>}</div></PublicPage>;
}
