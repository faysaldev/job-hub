import { CalendarCheck, Eye, FileCheck, Send } from "lucide-react";
import StageLine from "@/src/components/common/StageLine";
import { Band, BandHead } from "@/src/components/public/blocks";

const STEPS = [
  { icon: Send, title: "Apply once", text: "Send your resume and answer the questions the employer chose. You see the pay before you start." },
  { icon: Eye, title: "See when it is read", text: "The line moves when the employer opens your application, so you are not left guessing." },
  { icon: CalendarCheck, title: "Pick a time", text: "Choose one of the times on offer. It goes in both calendars." },
  { icon: FileCheck, title: "Decide on the offer", text: "Read the pay, the start date and the terms in one place, then answer." },
];
/** What happens after someone presses Apply. */
export default function StorySection() {
  return (
    <Band white labelledBy="story-heading"><BandHead id="story-heading" title="No more silent applications">This line follows every application on JobHub, for you and for the employer.</BandHead>
      <div className="max-sm:hidden"><StageLine bare at={2} steps={STEPS.map(({ title }) => title)} /></div>
      <ol className="grid gap-7 sm:grid-cols-4 sm:gap-0">{STEPS.map(({ icon: Icon, title, text }) => <li key={title} className="flex flex-col gap-2.5 sm:pr-7"><Icon aria-hidden="true" className="size-7 text-brand" strokeWidth={1.8} /><h3 className="text-tile font-bold text-ink">{title}</h3><p className="text-field text-ink-soft">{text}</p></li>)}</ol>
    </Band>
  );
}
