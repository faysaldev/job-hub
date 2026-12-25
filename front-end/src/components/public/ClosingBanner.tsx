import Link from "next/link";
import StageLine from "@/src/components/common/StageLine";
import { buttonVariants } from "@/src/components/ui/button";

export interface Step { label: string; href: string }
const FIND: Step = { label: "Find jobs", href: "/job" }, JOIN: Step = { label: "Create an account", href: "/sign-up" };
/** The last step of a public page: one sentence, two ways on, and the line that runs through the whole site. */
export default function ClosingBanner({ title = "Your next job could start with one search", steps = [FIND, JOIN] }: { title?: string; steps?: Step[] }) {
  return (
    <section className="pt-10 pb-22" aria-labelledby="closing-heading"><div className="jh-container"><div className="flex flex-wrap items-center justify-between gap-8 rounded-[calc(24px*var(--jh-corner))] bg-brand p-8 text-white sm:p-16">
      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 max-sm:basis-full"><h2 id="closing-heading" className="text-group font-bold tracking-[-.015em] text-balance sm:text-title sm:leading-[1.3]">{title}</h2>
        <div className="flex flex-wrap gap-2.5">{steps.map(({ label, href }, index) => <Link key={href} href={href} className={buttonVariants({ variant: index ? "ghost" : "outline", className: index ? "border border-white/50 text-white hover:bg-white/10" : "border-transparent" })}>{label}</Link>)}</div></div>
      <div aria-hidden="true" className="w-full rounded-2xl bg-white p-5.5 sm:w-95"><StageLine at={3} /></div>
    </div></div></section>
  );
}
