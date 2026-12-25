import Link from "next/link";
import { ArrowUpRight, ChartLine, Code, HeartPulse, Megaphone, PenTool, Settings2, Users, Wallet, BriefcaseBusiness } from "lucide-react";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import type { CategoryCount } from "@/src/components/home/HeroSection";

const ICONS: Record<string, typeof Code> = { technology: Code, design: PenTool, marketing: Megaphone, sales: ChartLine, finance: Wallet, hr: Users, operations: Settings2, healthcare: HeartPulse };

export default function CategorySection({ categories }: { categories: CategoryCount[] }) {
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="job-categories-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="job-categories-heading" title="Browse by field">Counts are for jobs open right now.</SectionHeading></Reveal>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {categories.map(({ id, name, count }, index) => { const Icon = ICONS[id] || BriefcaseBusiness; return (
            <li key={id}><Reveal delay={index % 4 * 70} className="h-full"><Link href={`/job?category=${encodeURIComponent(id)}`} className="group relative flex h-full flex-col rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg sm:p-6">
              <span className="mb-8 grid size-11 place-items-center rounded-xl bg-brand-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white sm:mb-10"><Icon aria-hidden="true" className="size-5" /></span>
              <ArrowUpRight aria-hidden="true" className="absolute right-5 top-5 size-5 text-gray-400 transition group-hover:text-brand" />
              <h3 className="font-semibold text-ink">{name}</h3><p className="mt-1 text-sm text-ink-soft">{count ? `${count.toLocaleString("en-US")} open ${count === 1 ? "job" : "jobs"}` : "No open jobs yet"}</p>
            </Link></Reveal></li>); })}
        </ul>
      </div>
    </section>
  );
}
