import { CircleDollarSign, EyeOff, Flag, ListChecks } from "lucide-react";
import Reveal from "@/src/components/motion/Reveal";
import WordReveal from "@/src/components/motion/WordReveal";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import PublicPage, { Mark, PageHero, SectionHeading } from "@/src/components/public/PublicPage";

const values = [
  { icon: CircleDollarSign, title: "Pay comes first", text: "A job cannot be published without a pay range. The same figures feed the salaries page, so anyone can compare." },
  { icon: ListChecks, title: "No silent applications", text: "Each application shows its stage, and people hear from us when something changes." },
  { icon: EyeOff, title: "Honest reviews, kept anonymous", text: "People can write about a workplace without giving their name. Our staff read each review before it is shown." },
  { icon: Flag, title: "Problems get looked at", text: "Any job can be reported. Companies can ask to be verified, and the badge appears only after a check." },
];
export default function AboutPage() {
  return (
    <PublicPage>
      <PageHero title={<>Hiring should be <Mark>clear</Mark> for both sides</>}>JobHub is a place to find work and to hire. Job seekers and employers see the same steps, the same dates and the same offer.</PageHero>
      <section aria-labelledby="values-heading" className="bg-canvas pt-8 pb-20 sm:pb-28"><div className="jh-container"><SectionHeading id="values-heading" title="What we hold on to" />
        <ul className="grid gap-5 sm:grid-cols-2">{values.map(({ icon: Icon, title, text }, index) => <li key={title}><Reveal delay={index % 2 * 90} className="h-full"><div className="h-full rounded-2xl border border-line bg-white p-7 shadow-sm sm:p-9"><span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand"><Icon aria-hidden="true" className="size-5" /></span>
          <h3 className="mt-6 text-xl font-semibold text-ink">{title}</h3><p className="mt-2 max-w-md leading-7 text-ink-soft">{text}</p></div></Reveal></li>)}</ul></div></section>
      <section aria-label="Why we built it" className="bg-white py-24 sm:py-32"><div className="jh-container"><WordReveal className="mx-auto max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl sm:leading-[1.2]">Looking for a job takes time and hope. The least a website can do is tell you the truth about the job and the pay.</WordReveal></div></section>
      <ClosingBanner />
    </PublicPage>
  );
}
