import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CalendarDays, ChartLine, ClipboardCheck, Globe, Users } from "lucide-react";
import PublicPage, { Mark, PageHero, SectionHeading } from "@/src/components/public/PublicPage";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import FaqList from "@/src/components/public/FaqList";
import Reveal from "@/src/components/motion/Reveal";
import { EMPLOYER_STEPS, StepList } from "@/src/components/home/StepsSection";
import { buttonVariants } from "@/src/components/ui/button";
import { FAQ } from "@/src/lib/faq";

export const metadata: Metadata = { title: "Hire with JobHub", description: "Post a job, review applicants with your team, plan interviews and send offers in one place. Your first job is free.", alternates: { canonical: "/employers" } };
const tools = [
  { icon: Users, title: "One place for your team", text: "Invite colleagues, share notes on applicants and choose what each person may do." },
  { icon: ClipboardCheck, title: "Questions and skill tests", text: "Ask what matters before the first call, and invite people to a short timed test." },
  { icon: CalendarDays, title: "Interviews without the back and forth", text: "Share the times that suit you. The candidate picks one and both of you get a reminder." },
  { icon: Globe, title: "Your own careers page", text: "All your open jobs at one address that you can share anywhere." },
  { icon: ChartLine, title: "Clear hiring figures", text: "See how many people view, apply and reach an interview for each job." },
  { icon: BadgeCheck, title: "A verified badge", text: "Ask our staff to check your company, so applicants know who they are writing to." },
];
export default function Page() {
  return (
    <PublicPage>
      <PageHero title={<>Hire people who know <Mark>what you offer</Mark></>} actions={<><Link href="/recruiter/create-job" className={buttonVariants({ size: "lg" })}>Post a job for free</Link><Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>See prices</Link></>}>
        Applicants see the pay and the place before they apply. You see their answers, their experience and the next step.</PageHero>
      <section aria-labelledby="tools-heading" className="bg-canvas pt-8 pb-20 sm:pb-28"><div className="jh-container"><SectionHeading id="tools-heading" title="What you can do here" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{tools.map(({ icon: Icon, title, text }, index) => <li key={title}><Reveal delay={index % 3 * 80} className="h-full"><div className="h-full rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand"><Icon aria-hidden="true" className="size-5" /></span><h3 className="mt-6 text-lg font-semibold text-ink">{title}</h3><p className="mt-2 leading-7 text-ink-soft">{text}</p></div></Reveal></li>)}</ul></div></section>
      <section aria-labelledby="hire-steps-heading" className="bg-white py-20 sm:py-28"><div className="jh-container"><SectionHeading id="hire-steps-heading" title="From a new job to a signed offer" /><StepList steps={EMPLOYER_STEPS} /></div></section>
      <section aria-labelledby="employer-questions" className="bg-canvas py-20 sm:py-28"><div className="jh-container max-w-3xl!"><SectionHeading id="employer-questions" title="Questions from employers" /><FaqList questions={FAQ[1].questions} /></div></section>
      <ClosingBanner employers />
    </PublicPage>
  );
}
