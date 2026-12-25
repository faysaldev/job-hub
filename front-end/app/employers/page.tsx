import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ChartColumn, ClipboardCheck, Globe, HandCoins, Users } from "lucide-react";
import StageLine from "@/src/components/common/StageLine";
import { Band, Bars, Panel } from "@/src/components/public/blocks";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import PublicPage from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";

export const metadata: Metadata = { title: "Hire with JobHub", description: "Post a job, review applicants with your team, plan interviews and send offers in one place. Your first job is free.", alternates: { canonical: "/employers" } };
const steps = [["Post the job", "Four short steps. Start from a template and add your own questions."], ["Read together", "Your team leaves notes and moves people along the same board."], ["Interview", "Offer your free times. The candidate picks one."], ["Make the offer", "Send the pay and your message from the same page."]];
const tools = [
  { icon: ClipboardCheck, title: "Skill tests", text: "Send a short timed test. JobHub marks it." },
  { icon: HandCoins, title: "Offers to talk", text: "Write first to people who fit, with the pay shown." },
  { icon: Globe, title: "Careers page", text: "All your open jobs at one address." },
  { icon: ChartColumn, title: "Hiring figures", text: "See how many people view, apply and reach an interview." },
  { icon: BadgeCheck, title: "Verified badge", text: "Our staff check your company, so applicants know who is writing." },
  { icon: Users, title: "Team access", text: "Owners, recruiters and interviewers each see what they need." },
];
const heading = "text-section font-bold tracking-[-.015em] text-ink";
export default function Page() {
  return (
    <PublicPage className="bg-canvas">
      <section className="bg-white"><div className="jh-container grid items-center gap-x-16 gap-y-12 py-14 sm:py-18 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-5.5"><h1 className="text-headline leading-[1.08] font-bold tracking-[-.04em] text-ink sm:text-lead">Hire people who know what you offer</h1>
          <p className="max-w-130 text-lg leading-relaxed text-ink-soft">Applicants see the pay and the place before they apply. You see their answers, their experience and the next step.</p>
          <div className="flex flex-wrap gap-2.5"><Link href="/recruiter/create-job" className={buttonVariants({ size: "lg" })}>Post a job for free</Link><Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>See prices</Link></div></div>
        {/* A drawing of the applicant figures, with made-up numbers */}
        <div aria-hidden="true" className="rounded-[calc(24px*var(--jh-corner))] bg-brand-100 p-4.5 sm:p-9"><div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-lg sm:p-6"><div className="space-y-0.5"><p className="text-lg leading-snug font-bold text-ink">Senior frontend developer</p><p className="text-note text-ink-soft">23 applicants</p></div>
          <Bars max={23} items={[["Applied", 23], ["Read", 17], ["Shortlisted", 8], ["Interview", 4], ["Offer", 1]].map(([name, value]) => ({ name: String(name), value: Number(value) }))} /></div></div></div></section>
      <Band labelledBy="hire-steps"><h2 id="hire-steps" className={heading}>From a new job to a signed offer</h2><div className="max-sm:hidden"><StageLine at={3} bare steps={["Post", "Read", "Interview", "Offer"]} /></div>
        <ol className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([title, text], index) => <li key={title} className="space-y-2"><h3 className="text-tile leading-snug font-bold text-ink">{index + 1}. {title}</h3><p className="text-field text-ink-soft">{text}</p></li>)}</ol></Band>
      <Band white labelledBy="also"><div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_2fr]"><h2 id="also" className={heading}>Also included</h2>
        <ul className="grid gap-8 sm:grid-cols-2">{tools.map(({ icon: Icon, title, text }) => <li key={title} className="space-y-2"><Icon aria-hidden="true" className="size-6.5 text-brand" strokeWidth={1.8} /><h3 className="text-lg leading-snug font-bold text-ink">{title}</h3><p className="text-field text-ink-soft">{text}</p></li>)}</ul></div></Band>
      <ClosingBanner title="Post your first job in ten minutes" steps={[{ label: "Post a job for free", href: "/recruiter/create-job" }, { label: "Talk to us", href: "/contact" }]} />
    </PublicPage>
  );
}
