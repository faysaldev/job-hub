import Link from "next/link";
import { Check } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { Band } from "@/src/components/public/blocks";
import { buttonVariants } from "@/src/components/ui/button";

const points = ["One open job is free", "Questions, skill tests and interviews built in", "Your team works from the same page"];
const board: Array<[string, string[]]> = [["Read", ["Leo Costa", "Sara Islam", "Jon Berg"]], ["Interview", ["Amina Rahman", "Mona Weber"]], ["Offer", ["Ivy Chen"]]];

export default function EmployersSection() {
  return (
    <Band labelledBy="employers-heading" className="pt-5"><div className="grid items-center gap-x-14 gap-y-10 rounded-[calc(24px*var(--jh-corner))] bg-ink p-7 text-white sm:p-14 lg:grid-cols-[4fr_5fr]">
      <div className="flex flex-col items-start gap-5"><h2 id="employers-heading" className="text-group font-bold tracking-[-.015em] text-balance sm:text-4xl sm:leading-[1.3]">Hiring? See every applicant on one board</h2>
        <ul className="flex flex-col gap-2.5 text-field text-gray-200">{points.map((point) => <li key={point} className="flex gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-brand-400" />{point}</li>)}</ul>
        <div className="flex flex-wrap gap-2.5"><Link href="/recruiter/create-job" className={buttonVariants({ variant: "outline", className: "border-transparent" })}>Post a job for free</Link><Link href="/pricing" className={buttonVariants({ variant: "ghost", className: "border border-white/40 text-white hover:bg-white/10" })}>See prices</Link></div></div>
      {/* A drawing with made-up names */}
      <div aria-hidden="true" className="grid grid-cols-3 gap-2.5">{board.map(([stage, people]) => <div key={stage} className="flex min-w-0 flex-col gap-2.5 rounded-xl bg-gray-800 p-2.5 sm:p-3"><p className="text-sm font-bold">{stage}</p>
        {people.map((name) => <div key={name} className="flex flex-col gap-1.5 rounded-control bg-white p-2.5"><Avatar name={name} className="size-7.5" /><p className="text-note font-bold text-ink">{name}</p></div>)}</div>)}</div>
    </div></Band>
  );
}
