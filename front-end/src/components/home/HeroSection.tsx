import Link from "next/link";
import type { ReactNode } from "react";
import { FileCheck, PartyPopper } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import HeroSearch from "@/src/components/home/HeroSearch";
import { Pairs, Who } from "@/src/components/public/blocks";
import { Mark } from "@/src/components/public/PublicPage";
import { badgeVariants } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";

const TRY = [["Remote", "/job?work=remote"], ["Designer", "/job?s=Designer"], ["Data", "/job?s=Data"], ["Part time", "/job?type=part-time"]];

/** One stop on the line, with what the applicant sees there. */
function Pin({ title, low, delay, children }: { title: string; low?: boolean; delay: number; children: ReactNode }) {
  return <li className="jh-rise flex min-w-0 flex-col items-center" style={{ animationDelay: `${delay}ms` }}>
    <span className="pb-2.5 text-sm font-bold text-brand-700">{title}</span><span className="size-5.5 rounded-full border-6 border-brand bg-white" />
    <span className={`w-0.5 bg-brand-300 ${low ? "h-7.5 lg:h-18.5" : "h-7.5"}`} /><div className="flex w-full flex-col gap-3 rounded-2xl border border-line bg-white p-4.5 shadow-lg">{children}</div></li>;
}

/** Drawings of what happens on JobHub, with made-up names. They hold no information, so screen readers skip them. */
function Journey() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative pt-14 pb-18">
      <span className="absolute inset-x-0 top-24 hidden h-1 bg-brand-200 lg:block" />
      <ul className="jh-container relative grid items-start gap-x-5.5 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
        <Pin title="Applied" delay={100}><Who small picture={<CompanyLogo name="Nimbus Labs" className="size-10.5" />} name="Nimbus Labs" note="Senior frontend developer" />
          <p className="flex items-center gap-2 text-note text-ink"><FileCheck className="size-4.25 text-ok" />Resume and 3 answers sent</p></Pin>
        <Pin title="Read" low delay={200}><Who small picture={<Avatar name="Rafi Khan" className="size-10.5" />} name="Rafi Khan" note="Hiring at Nimbus Labs" />
          <p className="rounded-[4px_14px_14px_14px] bg-gray-100 px-3.5 py-3 text-sm leading-normal text-ink">Thanks for your clear answers. Can we talk this week?</p></Pin>
        <Pin title="Interview" delay={300}><p className="text-field font-bold text-ink">Choose a time</p>
          <div className="grid grid-cols-2 gap-2 text-center text-note font-bold">{["Tue 09:00", "Tue 10:30", "Wed 13:00", "Wed 15:30"].map((time, index) => <span key={time} className={`rounded-control border px-1 py-2.5 leading-tight ${index === 1 ? "border-brand bg-brand text-white" : "border-line text-ink"}`}>{time}</span>)}</div></Pin>
        <Pin title="Offer" low delay={400}><p className="flex items-center gap-2.5 text-base font-bold text-ink"><PartyPopper className="size-6 text-brand" />You have an offer</p>
          <Pairs items={[["Pay", "$78k a year"], ["Start", "1 February"]]} /><span className={buttonVariants({ className: "w-full" })}>Read the offer</span></Pin>
      </ul>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section className="overflow-hidden bg-white">
      <div className="jh-container flex flex-col items-center gap-6.5 pt-12 text-center sm:pt-19">
        <h1 className="max-w-215 text-title font-bold tracking-[-.045em] text-ink sm:text-lead lg:text-hero">Find your next <Mark>role</Mark> and follow every step</h1>
        <p className="max-w-150 text-balance text-lg leading-relaxed text-ink-soft sm:text-tile sm:leading-relaxed">Open jobs with the pay shown up front. Apply, talk to the employer and plan the interview in one place.</p>
        <HeroSearch />
        <ul className="flex flex-wrap items-center justify-center gap-2 text-note text-ink-soft"><li>Try</li>{TRY.map(([name, href]) => <li key={name}><Link href={href} className={badgeVariants({ variant: "outline", className: "transition-colors hover:border-brand-200 hover:text-brand" })}>{name}</Link></li>)}</ul>
      </div>
      <Journey />
    </section>
  );
}
