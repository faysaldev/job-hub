import Link from "next/link";
import { ChartCandlestick, CodeXml, Megaphone, PenTool, Settings, Stethoscope, TrendingUp, Users, type LucideIcon } from "lucide-react";
import { Band, BandHead } from "@/src/components/public/blocks";
import { badgeVariants } from "@/src/components/ui/badge";
import { openJobsText } from "@/src/lib/jobPresentation";

export interface CategoryCount { id: string; name: string; count: number }
const ICONS: Record<string, LucideIcon> = { technology: CodeXml, design: PenTool, marketing: Megaphone, sales: TrendingUp, finance: ChartCandlestick, hr: Users, operations: Settings, healthcare: Stethoscope };
const LOOKS = ["bg-brand text-white", "bg-rose-100 text-rose-950", "bg-warn-soft text-amber-950", "bg-emerald-100 text-emerald-950", "bg-gray-200 text-ink"];

/** Fields with open jobs get a tile. The others stay one click away. */
export default function CategorySection({ categories }: { categories: CategoryCount[] }) {
  const open = categories.filter(({ count }) => count > 0), others = categories.filter(({ count }) => !count);
  return (
    <Band white labelledBy="fields-heading"><BandHead id="fields-heading" title="Start with what you do">Counts are for jobs open right now.</BandHead>
      {open.length > 0 && <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">{open.map(({ id, name, count }, index) => { const Icon = ICONS[id] ?? Settings; return (
        <li key={id}><Link href={`/job?category=${encodeURIComponent(id)}`} className={`flex h-full min-h-37.5 flex-col justify-between gap-6 rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${LOOKS[index % LOOKS.length]}`}>
          <Icon aria-hidden="true" className="size-8.5" strokeWidth={1.8} /><span className="flex flex-col gap-0.5"><span className="text-lg leading-snug font-bold">{name}</span><span className="text-sm font-medium">{openJobsText(count)}</span></span></Link></li>); })}</ul>}
      {others.length > 0 && <ul className="flex flex-wrap items-center gap-2"><li className="text-note text-ink-soft">{open.length ? "No open jobs right now" : "Choose a field"}</li>{others.map(({ id, name }) => <li key={id}><Link href={`/job?category=${encodeURIComponent(id)}`} className={badgeVariants({ variant: "outline", className: "hover:text-brand" })}>{name}</Link></li>)}</ul>}
    </Band>
  );
}
