"use client";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { Columns, Panel, Rows, Ticks, textLink } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import type { EventDetails } from "@/src/redux/features/events/eventsApi";
import BoothChat from "./BoothChat";
import JoinButton from "./JoinButton";
import { WithEvent, phaseAt, useNow } from "./useEvent";

const QUESTIONS = ["What does the first month look like?", "Who would I work with every day?", "What happens after I apply?"];
function Booth({ event, boothId }: { event: EventDetails; boothId: string }) {
  const { isAdmin } = useAuth(), phase = phaseAt(event, useNow()), booth = event.booths.find(({ _id }) => _id === boothId);
  const back = <Link href={`/events/${event._id}`} className={`${textLink} inline-flex min-h-8 items-center gap-2 self-start text-field`}><ArrowLeft aria-hidden="true" className="size-4.5" />Back to {event.title}</Link>;
  if (!booth) return <div className="jh-container flex flex-col gap-6 pt-7 pb-18">{back}<EmptyState title="This booth is closed" description="The company is no longer at this event. Other booths may still be open." /></div>;
  const name = booth.company.companyName || "Company", allowed = event.registered || booth.mine || isAdmin;
  // The list may have been counted before this person came in.
  const here = Math.max(booth.here, allowed ? 1 : 0);
  return <div className="jh-container flex flex-col gap-6 pt-7 pb-18">{back}
    <Columns main={<Panel as="div" className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3.5"><CompanyLogo name={name} src={booth.company.companyLogo} className="size-13" /><div className="min-w-0"><h1 className="text-lg leading-snug font-bold wrap-break-word text-ink"><Link href={`/company/${booth.company._id}`} className="hover:text-brand">{name}</Link></h1><p className="text-note text-ink-soft">{booth.headline}</p></div></div>
        {phase === "live" && <Badge variant="brand"><Users />{here} {here === 1 ? "person" : "people"} here</Badge>}</div>
      {booth.description && <p className="text-field whitespace-pre-line text-ink-soft">{booth.description}</p>}
      {allowed ? <BoothChat boothId={booth._id} company={name} phase={phase} /> : <div className="flex min-h-60 flex-col items-center justify-center gap-4 border-t border-line pt-5 text-center"><p className="max-w-90 text-field text-ink-soft">{phase === "past" ? "This event is over. Only people who joined can read its chats." : "Join the event to read this chat and ask your question."}</p>{phase !== "past" && <JoinButton event={event} />}</div>}
    </Panel>} side={<>
      {booth.jobs.length > 0 && <Panel title="Jobs at this booth"><Rows label={`Jobs at ${name}`} className="*:first:pt-1 *:last:pb-0">{booth.jobs.map((job) => <li key={job._id} className="flex flex-col items-start gap-2"><div><p className="font-bold wrap-break-word text-ink">{job.title}</p><p className="text-note text-ink-soft">{jobPay(job) || [job.location, jobWord(job.locationType)].filter(Boolean).join(", ")}</p></div><Link href={`/job/${job._id}`} aria-label={`View ${job.title}`} className={buttonVariants({ variant: "outline", className: "w-full" })}>View job</Link></li>)}</Rows></Panel>}
      <Panel title="Good questions to ask"><Ticks items={QUESTIONS} /></Panel></>} />
  </div>;
}
export default function BoothPage({ id, boothId }: { id: string; boothId: string }) {
  return <PublicPage className="bg-canvas"><WithEvent id={id}>{(event) => <Booth event={event} boothId={boothId} />}</WithEvent></PublicPage>;
}
