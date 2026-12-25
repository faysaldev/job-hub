import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Scene } from "@/src/components/home/art";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import type { CategoryCount } from "@/src/components/home/HeroSection";

const tile = "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg";
const chip = "inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink shadow-xs transition hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand";
const jobs = (count: number) => `${count.toLocaleString("en-US")} open ${count === 1 ? "job" : "jobs"}`;
const WORKPLACES = [
  { id: "remote", title: "From home", text: "Jobs without a trip to work." },
  { id: "hybrid", title: "A bit of both", text: "Some days at home, some at the office." },
  { id: "onsite", title: "At the workplace", text: "Jobs with your team around you." },
];

/** Fields with open jobs get a picture. The others stay one click away. */
export default function CategorySection({ categories, places }: { categories: CategoryCount[]; places: Array<{ name: string; count: number }> }) {
  const open = categories.filter(({ count }) => count > 0), others = categories.filter(({ count }) => !count);
  const width = open.length === 1 ? "lg:col-span-12" : open.length === 2 || open.length === 4 ? "lg:col-span-6" : "lg:col-span-4";
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="job-categories-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="job-categories-heading" title="Start with what you do">Counts are for jobs open right now.</SectionHeading></Reveal>
        {open.length > 0 && <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
          {open.map(({ id, name, count }, index) => (
            <li key={id} className={width}><Reveal delay={index % 3 * 80} className="h-full"><Link href={`/job?category=${encodeURIComponent(id)}`} className={tile}>
              <span className="block bg-brand-50 px-6 pt-6 pb-4"><Scene name={id} className="mx-auto h-40 max-w-sm" /></span>
              <span className="flex items-center justify-between gap-4 p-6"><span><h3 className="text-lg font-semibold text-ink">{name}</h3><span className="mt-0.5 block text-sm text-ink-soft">{jobs(count)}</span></span>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gray-100 text-ink transition group-hover:bg-brand group-hover:text-white"><ArrowUpRight aria-hidden="true" className="size-5" /></span></span>
            </Link></Reveal></li>))}
        </ul>}
        {others.length > 0 && <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5"><span className="mr-1 text-sm text-ink-soft">{open.length ? "No open jobs yet in" : "Choose a field"}</span>{others.map(({ id, name }) => <Link key={id} href={`/job?category=${encodeURIComponent(id)}`} className={chip}>{name}</Link>)}</div>}

        <Reveal className="mt-20"><h3 className="text-center text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Then choose where you do it</h3></Reveal>
        <ul className="jh-slider max-md:-mx-4 max-md:flex max-md:overflow-x-auto max-md:px-4 max-md:pb-4 mt-8 grid gap-5 md:grid-cols-3">
          {WORKPLACES.map(({ id, title, text }, index) => <li key={id} className="max-md:w-72 max-md:shrink-0 max-md:snap-center"><Reveal delay={index * 80} className="h-full"><Link href={`/job?work=${id}`} className={`${tile} p-6`}>
            <Scene name={id} className="mx-auto h-32 max-w-xs" /><span className="mt-6 flex items-center justify-between gap-3 text-lg font-semibold text-ink">{title}<ArrowUpRight aria-hidden="true" className="size-5 text-gray-400 transition group-hover:text-brand" /></span><span className="mt-1 text-sm text-ink-soft">{text}</span></Link></Reveal></li>)}
        </ul>
        {places.length > 0 && <ul aria-label="Places with open jobs" className="mt-6 flex flex-wrap justify-center gap-2.5">{places.slice(0, 10).map(({ name, count }) => <li key={name}><Link href={`/job?location=${encodeURIComponent(name)}`} className={chip}><MapPin aria-hidden="true" className="size-4 text-gray-400" />{name}<span className="text-ink-soft">{count}</span></Link></li>)}</ul>}
      </div>
    </section>
  );
}
