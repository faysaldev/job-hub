import Link from "next/link";
import { Bell, Check, CircleCheck, MapPin, MousePointer2 } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Face } from "@/src/components/home/art";
import HeroSearch from "@/src/components/home/HeroSearch";
import CountUp from "@/src/components/motion/CountUp";
import Parallax from "@/src/components/motion/Parallax";
import { Mark } from "@/src/components/public/PublicPage";
import { formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import type { DiscoveryCompany, DiscoveryJob, DiscoveryPayload } from "@/src/redux/features/generals/generalsApi";

export interface CategoryCount { id: string; name: string; count: number }
const card = "rounded-2xl border border-line bg-white shadow-2xl";
const pay = (job: DiscoveryJob) => job.salaryMin || job.salaryMax ? formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency) : "";

/** Who is talking to whom, as a labelled pointer. */
function Tag({ label, className, look, flip }: { label: string; className: string; look: number; flip?: boolean }) {
  return <div className={`relative flex items-center gap-2 ${flip ? "flex-row-reverse" : ""}`}><Face look={look} className="size-14 border-4 border-white shadow-lg" />
    <span className={`rounded-lg px-3 py-1.5 text-sm font-semibold shadow-lg ${className}`}>{label}</span>
    <MousePointer2 className={`absolute -top-5 size-5 fill-current ${flip ? "-right-3 rotate-90" : "-left-3"} ${className.includes("amber") ? "text-amber-300" : "text-emerald-300"}`} /></div>;
}

/** Drawings of what happens on JobHub, around the heading. They hold no information, so screen readers skip them. */
function FloatingCards() {
  const stages = ["Applied", "Viewed", "Interview", "Offer"];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block">
      <Parallax from="top" speed={-0.18} className="absolute left-0 top-24"><div className="jh-rise" style={{ animationDelay: "150ms" }}><div className="jh-float"><div className={`${card} w-64 -rotate-6 p-4`}>
        <div className="flex items-center justify-between"><p className="text-sm font-semibold text-ink">Your application</p><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">In progress</span></div>
        <div className="mt-5 grid grid-cols-4">{stages.map((stage, index) => <div key={stage} className="relative text-center">
          {index > 0 && <span className={`absolute right-1/2 top-1.5 h-0.5 w-full ${index < 3 ? "bg-brand" : "bg-line"}`} />}
          <span className={`relative mx-auto block size-3.5 rounded-full border-2 bg-white ${index < 3 ? "border-brand" : "border-line-strong"}`} /><span className="mt-2 block text-xs text-ink-soft">{stage}</span></div>)}</div>
      </div></div></div></Parallax>
      <Parallax from="top" speed={-0.06} className="absolute left-28 top-80"><div className="jh-rise" style={{ animationDelay: "300ms" }}><div className="jh-float" style={{ animationDelay: "-3s" }}><div className="rotate-3"><Tag label="Candidate" look={1} className="bg-emerald-200 text-emerald-950" flip /></div></div></div></Parallax>
      <Parallax from="top" speed={-0.1} className="absolute right-10 top-20"><div className="jh-rise" style={{ animationDelay: "250ms" }}><div className="jh-float" style={{ animationDelay: "-5s" }}><div className="rotate-3"><Tag label="Employer" look={2} className="bg-amber-200 text-amber-950" /></div></div></div></Parallax>
      <Parallax from="top" speed={-0.24} className="absolute right-0 top-60"><div className="jh-rise" style={{ animationDelay: "400ms" }}><div className="jh-float" style={{ animationDelay: "-1.5s" }}><div className={`${card} flex w-64 rotate-3 gap-3 p-4`}>
        <Face look={2} />
        <div><p className="text-sm font-semibold text-ink">Message from the employer</p><p className="mt-1 text-sm leading-5 text-ink-soft">We liked your application. Which time suits you for a call?</p></div>
      </div></div></div></Parallax>
    </div>
  );
}

function CategoryRing({ categories, total }: { categories: CategoryCount[]; total: number }) {
  const shown = categories.filter(({ count }) => count > 0).slice(0, 3);
  const colours = ["text-brand", "text-amber-400", "text-emerald-400"];
  let start = 0;
  return (
    <div className={`${card} w-48 p-4`}>
      <p className="text-sm font-semibold text-ink">Open jobs by field</p>
      <svg viewBox="0 0 36 36" className="mx-auto my-3 size-24 -rotate-90"><circle cx="18" cy="18" r="14" fill="none" strokeWidth="5" className="stroke-gray-200" />
        {shown.map(({ id, count }, index) => { const share = count / total * 100, from = start; start += share;
          return <circle key={id} cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="5" pathLength="100" strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={-from} className={colours[index]} />; })}</svg>
      <ul className="space-y-1">{shown.map(({ id, name, count }, index) => <li key={id} className="flex items-center gap-2 text-xs text-ink-soft"><span className={`size-2 rounded-full bg-current ${colours[index]}`} /><span className="truncate">{name}</span><span className="ml-auto font-semibold text-ink">{count}</span></li>)}</ul>
    </div>
  );
}

export default function HeroSection({ jobs, categories, companies, totals }: { jobs: DiscoveryJob[]; categories: CategoryCount[]; companies: DiscoveryCompany[]; totals?: DiscoveryPayload["totals"] }) {
  const [first, ...others] = jobs;
  const open = totals?.jobs ?? 0;
  return (
    <section className="relative overflow-hidden bg-white pt-16 sm:pt-20">
      <div aria-hidden="true" className="absolute left-1/2 top-[34rem] h-[60rem] w-[max(150%,90rem)] -translate-x-1/2 rounded-[50%] bg-canvas" />
      <div className="jh-container relative">
        <FloatingCards />
        <div className="relative mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-ink sm:text-6xl sm:leading-[1.12]">Find your next <Mark><span className="sr-only">job</span><span aria-hidden="true" className="jh-words">{["job", "role", "team", "job"].map((word, index) => <span key={index}>{word}</span>)}</span></Mark> and follow every step</h1>
          <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-ink-soft sm:text-lg">Search open jobs with the pay shown up front. Apply, message employers and plan interviews in one place.</p>
          <HeroSearch />
          <p className="mt-5 text-sm text-ink-soft">Hiring? <Link href="/employers" className="font-semibold text-brand underline-offset-4 hover:underline">See how it works for employers</Link></p>
        </div>

        {first && (
          <div className="relative mx-auto mt-14 h-72 max-w-3xl sm:mt-16 sm:h-[26rem] lg:max-w-5xl">
            <div className="absolute left-0 top-28 hidden w-56 lg:block">
              <p className="text-sm text-ink-soft">Hiring now</p>
              <ul className="mt-3 space-y-2.5">{companies.filter(({ openJobs }) => openJobs > 0).slice(0, 3).map((company) => <li key={company._id}><Link href={`/company/${company._id}`} className="flex items-center gap-2.5 font-semibold text-ink hover:text-brand">
                <CompanyLogo name={company.companyName} src={company.companyLogo} className="size-8" /><span className="truncate">{company.companyName}</span></Link></li>)}</ul>
            </div>
            <Parallax from="top" speed={-0.05} className="absolute inset-x-0 top-0 z-20 mx-auto w-full max-w-sm sm:left-[14%] sm:right-auto lg:left-[27%]">
              <Link href={`/job/${first._id}`} className={`${card} jh-rise relative block p-6 transition-shadow`} style={{ animationDelay: "200ms" }}>
                <span aria-hidden="true" className="absolute -right-2 -top-5 sm:-right-4 grid size-12 place-items-center rounded-full border-2 border-brand bg-white shadow-lg"><Bell className="size-5 text-ink" /><span className="absolute right-2.5 top-2.5 size-2.5 rounded-full border-2 border-white bg-destructive" /></span>
                <span className="flex items-center gap-4"><CompanyLogo name={first.company?.companyName || "?"} src={first.company?.companyLogo} className="size-14" />
                  <span className="min-w-0"><span className="block truncate text-lg font-semibold text-ink">{first.title}</span><span className="block truncate text-sm text-ink-soft">{first.company?.companyName}</span></span></span>
                <span className="mt-6 grid grid-cols-3 gap-3 text-sm font-medium text-ink">{[jobWord(first.type), jobWord(first.locationType), pay(first)].filter(Boolean).map((fact) => <span key={fact} className="border-t-4 border-line pt-2">{fact}</span>)}</span>
                <span className="mt-5 flex items-center gap-2 rounded-xl bg-canvas p-3.5 text-sm text-ink-soft"><MapPin aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{first.location || "Remote"}</span><span className="ml-auto shrink-0 font-semibold text-brand">View job</span></span>
              </Link>
            </Parallax>
            {others.length > 0 && <Parallax from="top" speed={-0.12} className="absolute right-[4%] top-44 z-10 hidden w-80 sm:block lg:right-[15%]">
              <div className={`${card} jh-rise p-5 pt-16`} style={{ animationDelay: "350ms" }}><div className="mb-3 flex items-center justify-between"><p className="font-semibold text-ink">New jobs</p><Link href="/job" className="text-sm font-semibold text-brand hover:underline">View all</Link></div>
                <ul className="space-y-3.5">{others.slice(0, 3).map((job) => <li key={job._id} className="flex items-center gap-3"><CompanyLogo name={job.company?.companyName || "?"} src={job.company?.companyLogo} className="size-9" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{job.title}</span><span className="block truncate text-xs text-ink-soft">{pay(job)}</span></span><CircleCheck aria-hidden="true" className="size-4 shrink-0 text-brand" /></li>)}</ul></div>
            </Parallax>}
            {open > 0 && <div aria-hidden="true" className="absolute right-0 top-6 z-10 hidden lg:block"><Parallax from="top" speed={-0.2}><div className="jh-rise" style={{ animationDelay: "500ms" }}><CategoryRing categories={categories} total={open} /></div></Parallax></div>}
          </div>
        )}
        {!first && <div className="h-24" />}
      </div>
      {open > 0 && (
        <div className="relative z-30 border-t border-line bg-white"><dl className="jh-container grid grid-cols-3 divide-x divide-line py-8 text-center">
          {([[open, open === 1 ? "open job" : "open jobs"], [totals?.companies ?? 0, totals?.companies === 1 ? "company hiring" : "companies hiring"]] as Array<[number, string]>).map(([value, label]) => <div key={label} className="flex flex-col-reverse justify-end px-2"><dt className="mt-1 text-sm text-ink-soft">{label}</dt><dd className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"><CountUp value={value} /></dd></div>)}
          <div className="flex flex-col-reverse justify-end px-2"><dt className="mt-1 text-sm text-ink-soft">jobs with the pay shown</dt><dd className="flex items-center justify-center gap-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-ink"><Check aria-hidden="true" className="size-6 text-brand" />All</dd></div>
        </dl></div>
      )}
    </section>
  );
}
