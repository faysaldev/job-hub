import Link from "next/link";
import { Check } from "lucide-react";
import { Face } from "@/src/components/home/art";
import Parallax from "@/src/components/motion/Parallax";
import Reveal from "@/src/components/motion/Reveal";
import { buttonVariants } from "@/src/components/ui/button";

const points = ["Your first job is free to post", "Your own questions for applicants", "Notes, stages and interviews shared with your team", "A careers page with all your open jobs"];
const columns = [["Applied", [0, 1, 3]], ["Shortlist", [2, 4]], ["Interview", [1]]] as const;

export default function EmployersSection() {
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="employers-heading"><div className="jh-container"><Reveal>
      <div className="grid items-center overflow-hidden rounded-3xl bg-ink text-white lg:grid-cols-2">
        <div className="p-8 sm:p-14"><h2 id="employers-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Hiring? Move people forward, not files</h2>
          <ul className="mt-7 mb-10 space-y-3.5">{points.map((point) => <li key={point} className="flex items-start gap-3 text-white/85"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand text-white"><Check aria-hidden="true" className="size-3" /></span>{point}</li>)}</ul>
          <div className="flex flex-wrap gap-3"><Link href="/employers" className={buttonVariants({ variant: "outline", size: "lg", className: "border-transparent" })}>Work with us</Link><Link href="/pricing" className={buttonVariants({ variant: "ghost", size: "lg", className: "border border-white/40 text-white hover:bg-white/10" })}>See prices</Link></div></div>
        <div aria-hidden="true" className="relative min-h-80 self-stretch overflow-hidden bg-brand p-6 sm:p-10"><Parallax speed={-0.06}><div className="jh-board mx-auto grid max-w-lg grid-cols-3 gap-3 rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
          {columns.map(([stage, people], column) => <div key={stage} className="min-h-64 rounded-xl bg-canvas p-2.5"><p className="mb-2.5 text-xs font-semibold text-ink-soft">{stage}</p><div className="space-y-2.5">{people.map((look, row) => <div key={row} className={`rounded-xl border border-line bg-white p-2.5 shadow-sm ${column === 1 && row === 1 ? "jh-moves" : ""}`}><Face look={look} className="size-8" /><span className="mt-2 block h-2 rounded-full bg-gray-200" /><span className="mt-1.5 block h-2 w-1/2 rounded-full bg-gray-200" /></div>)}</div></div>)}
        </div></Parallax></div>
      </div>
    </Reveal></div></section>
  );
}
