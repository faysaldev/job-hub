import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, BellRing, CalendarDays, Check, Clock, MessageSquare, Star } from "lucide-react";
import { Face } from "@/src/components/home/art";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";

const slip = "flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-medium text-ink shadow-lg";
/* Every tool below exists in the product. Change them when it changes. */
const tools: Array<{ title: string; text: string; href: string; action: string; className: string; back: string; picture: ReactNode }> = [
  { title: "New jobs come to you", text: "Save a search once and get a message when a job fits it.", href: "/job", action: "Set up a search", className: "lg:col-span-7", back: "bg-brand-100",
    picture: <div className="mx-auto w-72 space-y-2.5"><p className={`${slip} jh-art-slide`}><BellRing className="size-5 text-brand" />New jobs for your search</p>{["Designer, remote", "Pay from $50k"].map((name) => <p key={name} className={`${slip} ml-6`}><Check className="size-4 text-emerald-600" />{name}</p>)}</div> },
  { title: "Show what you can do", text: "Pass a short skill test and the badge appears on your profile.", href: "/sign-up", action: "Create a profile", className: "lg:col-span-5", back: "bg-amber-100",
    picture: <div className="mx-auto w-56 rounded-2xl border border-line bg-white p-5 text-center shadow-lg"><Face look={4} className="mx-auto size-16" /><p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-900"><BadgeCheck className="jh-art-pulse size-4" />Skill tested</p></div> },
  { title: "Ask people who worked there", text: "Read company reviews and interview stories before you say yes.", href: "/companies", action: "Look up a company", className: "lg:col-span-4", back: "bg-emerald-100",
    picture: <div className="mx-auto w-60 rounded-2xl border border-line bg-white p-4 shadow-lg"><p className="flex gap-1">{[1, 2, 3, 4, 5].map((step) => <Star key={step} className={`size-5 ${step < 5 ? "fill-amber-400 text-amber-400" : "jh-art-pulse text-gray-300"}`} />)}</p><span className="mt-3 block h-2.5 rounded-full bg-gray-200" /><span className="mt-2 block h-2.5 w-2/3 rounded-full bg-gray-200" /></div> },
  { title: "Meet employers live", text: "Join a hiring event and talk to companies at their booth.", href: "/events", action: "See events", className: "lg:col-span-4", back: "bg-rose-100",
    picture: <div className="mx-auto w-60"><p className={slip}><CalendarDays className="size-5 text-brand" />Hiring event</p><div className="mt-4 flex justify-center -space-x-3">{[0, 1, 2, 3].map((look) => <Face key={look} look={look} className="size-12 border-4 border-white" />)}</div></div> },
  { title: "Never lose a message", text: "Chat, interview times and offers sit next to your application.", href: "/how-it-works", action: "How it works", className: "lg:col-span-4", back: "bg-brand-50",
    picture: <div className="mx-auto w-60 space-y-2.5"><p className={`${slip} w-fit`}><MessageSquare className="size-4 text-brand" />Can we talk?</p><p className={`jh-art-slide ml-auto flex w-fit items-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-medium text-white shadow-lg`}><Clock className="size-4" />10:30 suits me</p></div> },
];

export default function ToolsSection() {
  return (
    <section className="bg-white py-20 sm:py-28" aria-labelledby="tools-heading"><div className="jh-container">
      <Reveal><SectionHeading id="tools-heading" title="More than a list of jobs">Free tools for the whole search.</SectionHeading></Reveal>
      <ul className="jh-slider max-sm:-mx-4 max-sm:flex max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-12">{tools.map(({ title, text, href, action, className, back, picture }, index) => (
        <li key={title} className={`max-sm:w-72 max-sm:shrink-0 max-sm:snap-center ${className} ${index ? "" : "sm:max-lg:col-span-2"}`}><Reveal delay={index % 3 * 80} className="h-full"><Link href={href} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
          <span aria-hidden="true" className={`grid h-56 place-items-center overflow-hidden px-4 ${back}`}><span className="block w-full">{picture}</span></span>
          <span className="flex flex-1 flex-col p-6 sm:p-7"><h3 className="text-xl font-semibold tracking-tight text-ink">{title}</h3><span className="mt-2 mb-5 leading-7 text-ink-soft">{text}</span><span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand">{action}<ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span></span>
        </Link></Reveal></li>))}</ul>
    </div></section>
  );
}
