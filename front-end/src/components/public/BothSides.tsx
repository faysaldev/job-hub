"use client";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Check, Columns3, FilePlus2, PartyPopper, Route, Search, UserRound, type LucideIcon } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import StageLine from "@/src/components/common/StageLine";
import { Intro, Pairs, Tags, Ticks, Who } from "@/src/components/public/blocks";
import { buttonVariants } from "@/src/components/ui/button";

const Mini = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-sm">{children}</div>;
const Name = ({ children }: { children: ReactNode }) => <p className="text-field font-bold text-ink">{children}</p>;
const fake = (text: string) => <span className={buttonVariants({ className: "w-full" })}>{text}</span>;
const times = <Mini><Name>Choose a time</Name><div className="flex flex-wrap gap-2">{["Tue 09:00", "Tue 10:30", "Wed 13:00"].map((time, index) => <span key={time} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold ${index === 1 ? "border-ink bg-ink text-white" : "border-line-strong text-ink"}`}>{time}</span>)}</div></Mini>;

/* Small drawings of the real screens, with made-up names. Screen readers get the text beside them. */
type Part = [LucideIcon, string, string, ReactNode];
const SIDES: Record<"job-seekers" | "employers", { label: string; parts: Part[] }> = {
  "job-seekers": { label: "I am looking for work", parts: [
    [UserRound, "Make your profile", "Add your experience and skills by hand, or upload a resume and check what we read from it.", <Mini key="1"><Name>Profile</Name><div className="h-2 rounded-full bg-gray-100"><div className="h-2 w-3/4 rounded-full bg-brand" /></div><Ticks items={["Your details", "Work experience", "Skills"]} /></Mini>],
    [Search, "Find jobs and apply", "Filter by pay, place and type of work. Save a search and we write to you when something new fits.", <Mini key="2"><Tags variant="brand" items={["Remote", "From $40,000"]} /><Who picture={<CompanyLogo name="Nimbus Labs" className="size-10.5" />} name="Senior frontend developer" note="$62k to $84k a year" />{fake("Apply")}</Mini>],
    [CalendarDays, "Talk and pick a time", "Message the employer and choose an interview time that suits you. We remind you before it starts.", times],
    [Route, "Follow it to the offer", "The same line shows you and the employer where things stand.", <Mini key="4"><StageLine at={3} /></Mini>],
  ] },
  employers: { label: "I am hiring", parts: [
    [FilePlus2, "Post the job", "Describe the work, give the pay range and write the questions you want answered. Your first job is free.", <Mini key="1"><Name>Senior frontend developer</Name><Pairs items={[["Pay", "$62k to $84k a year"], ["Place", "Remote"], ["Questions", "3"]]} />{fake("Publish")}</Mini>],
    [Columns3, "Read together", "Your team leaves notes and moves people along the same board. Applicants see each step.", <Mini key="2">{["Leo Costa", "Sara Islam"].map((name) => <Who key={name} picture={<Avatar name={name} className="size-10.5" />} name={name} note="Resume and 3 answers" />)}</Mini>],
    [CalendarDays, "Interview", "Offer your free times. The candidate picks one, and it goes in both calendars.", times],
    [PartyPopper, "Make the offer", "Send the pay and your message from the same page, and see the answer as soon as it is given.", <Mini key="4"><StageLine at={3} /><p className="flex items-center gap-2 text-field font-bold text-ink"><Check className="size-4.5 text-ok" />Offer sent</p></Mini>],
  ] },
};
type Side = keyof typeof SIDES;
/** The same application from both sides. The address keeps the chosen one, so it can be shared. */
export default function BothSides() {
  const [side, setSide] = useState<Side>("job-seekers");
  useEffect(() => { const read = () => { if (window.location.hash === "#employers") setSide("employers"); else if (window.location.hash === "#job-seekers") setSide("job-seekers"); }; read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read); }, []);
  const choose = (next: Side) => { setSide(next); window.history.replaceState(null, "", `#${next}`); };
  return <>
    <Intro title="How JobHub works" text="One application, seen from both sides. Choose yours."><div role="group" aria-label="Your side" className="flex flex-wrap justify-center gap-2">{(Object.keys(SIDES) as Side[]).map((key) => <button key={key} type="button" aria-pressed={side === key} onClick={() => choose(key)}
      className={`min-h-11 cursor-pointer rounded-full border px-4.5 text-sm font-bold transition-colors ${side === key ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-gray-400"}`}>{SIDES[key].label}</button>)}</div></Intro>
    {(Object.keys(SIDES) as Side[]).map((key) => <section key={key} hidden={side !== key} aria-label={SIDES[key].label} className="bg-white pt-8 pb-18"><ol className="jh-container flex flex-col gap-14 sm:gap-20">{SIDES[key].parts.map(([Icon, title, text, picture], index) =>
      <li key={title} className={`grid items-center gap-x-18 gap-y-8 ${index % 2 ? "lg:grid-cols-[5fr_4fr]" : "lg:grid-cols-[4fr_5fr]"}`}><div className={`flex flex-col gap-3 ${index % 2 ? "lg:order-2" : ""}`}><Icon aria-hidden="true" className="size-8.5 text-brand" strokeWidth={1.8} /><h2 className="text-group font-bold tracking-[-.015em] text-ink">{title}</h2><p className="max-w-115 text-prose leading-relaxed text-ink-soft">{text}</p></div>
        <div aria-hidden="true" className="rounded-[calc(20px*var(--jh-corner))] bg-canvas p-5 sm:p-12">{picture}</div></li>)}</ol></section>)}
  </>;
}
