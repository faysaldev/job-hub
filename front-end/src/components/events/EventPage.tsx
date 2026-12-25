"use client";
import Link from "next/link";
import { Radio, Store, Users } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { Facts, Panel, Who } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { eventTime, timeLeft } from "@/src/lib/events";
import { counted } from "@/src/lib/stages";
import type { EventDetails } from "@/src/redux/features/events/eventsApi";
import BoothForm from "./BoothForm";
import JoinButton from "./JoinButton";
import { WithEvent, phaseAt, useNow } from "./useEvent";

function Details({ event }: { event: EventDetails }) {
  const now = useNow(), phase = phaseAt(event, now), end = new Date(event.endsAt);
  return <>
    <section className="bg-ink text-white"><div className="jh-container flex flex-wrap items-end justify-between gap-6 py-10 sm:py-12">
      <div className="flex min-w-0 flex-[1_1_480px] flex-col items-start gap-3.5 max-sm:basis-full">{phase === "live" ? <Badge variant="success"><Radio />Live now</Badge> : <Badge variant="brand">{phase === "past" ? "Ended" : "Coming up"}</Badge>}
        <h1 className="text-title leading-[1.1] font-bold tracking-[-.035em] wrap-break-word sm:text-5xl">{event.title}</h1><p className="max-w-170 text-prose leading-relaxed whitespace-pre-line text-gray-300">{event.description}</p>
        <p className="text-field text-gray-300">Your name shows when you write in a chat.</p></div>
      <div className="flex flex-col items-start gap-3"><div><p className="text-part font-bold tracking-[-.015em]">{phase === "live" ? `${timeLeft(event.endsAt, now)} left` : phase === "upcoming" ? `Starts in ${timeLeft(event.startsAt, now)}` : "This event is over"}</p>
        <p className="text-gray-300">{phase === "live" && end.toDateString() === new Date(now).toDateString() ? `Ends at ${end.toLocaleTimeString(undefined, { timeStyle: "short" })}` : eventTime(event.startsAt, event.endsAt)}</p></div>{phase !== "past" && <JoinButton event={event} onDark />}</div></div></section>
    <div className="jh-container flex flex-col gap-6 pt-10 pb-18">
      {event.canOpenBooth && phase !== "past" && <BoothForm key={event.myBooth?._id || "new"} event={event} />}
      <h2 id="booths" className="text-part font-bold tracking-[-.015em] text-ink">Booths</h2>
      {!event.booths.length && <EmptyState icon={<Store size={22} aria-hidden="true" />} title="No booths yet" description="Companies can open one until the event ends." />}
      <ul aria-labelledby="booths" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,350px),1fr))] gap-5">{event.booths.map((booth) => { const name = booth.company.companyName || "Company"; return (
        <li key={booth._id}><Panel as="article" className="h-full"><Who picture={<CompanyLogo name={name} src={booth.company.companyLogo} className="size-12" />} name={name} note={booth.jobs.length ? `${counted(booth.jobs.length, "open job")} here` : "No jobs listed"} />
          <p className="line-clamp-4 text-field text-ink-soft">{booth.headline}{booth.description && `. ${booth.description}`.replace("..", ".")}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3">{phase === "live" ? <Facts items={[[Users, booth.here ? `${booth.here} ${booth.here === 1 ? "person" : "people"} here` : "Nobody here yet"]]} /> : <span />}<Link href={`/events/${event._id}/booth/${booth._id}`} aria-label={`Visit the booth of ${name}`} className={buttonVariants({ variant: "outline" })}>Visit booth</Link></div></Panel></li>); })}</ul>
    </div></>;
}
export default function EventPage({ id }: { id: string }) {
  return <PublicPage className="bg-canvas"><WithEvent id={id}>{(event) => <Details event={event} />}</WithEvent></PublicPage>;
}
