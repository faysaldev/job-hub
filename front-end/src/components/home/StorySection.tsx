"use client";
import Link from "next/link";
import { SEEKER_STEPS, pictures } from "@/src/components/home/StepsSection";
import { SectionHeading } from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";
import { useActiveSection } from "@/src/hooks/useActiveSection";

const IDS = SEEKER_STEPS.map((_, index) => `step-${index + 1}`);
/** On large screens the picture stays in place and changes as each step is scrolled past. On phones each step has its own. */
export default function StorySection() {
  const at = Math.max(0, IDS.indexOf(useActiveSection(IDS)));
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="steps-heading">
      <div className="jh-container">
        <SectionHeading id="steps-heading" title="From first search to signed offer" className="lg:mb-0">Four steps, all on JobHub.</SectionHeading>
        <div className="grid lg:grid-cols-2 lg:gap-20">
          <div className="relative">
            <span aria-hidden="true" className="absolute bottom-[25vh] left-6 top-[25vh] hidden w-0.5 rounded-full bg-gray-200 lg:block"><span className="block h-full origin-top rounded-full bg-brand transition-transform duration-500" style={{ transform: `scaleY(${at / (IDS.length - 1)})` }} /></span>
            <ol className="space-y-14 lg:space-y-0">{SEEKER_STEPS.map(({ icon: Icon, title, text, picture }, index) => (
              <li key={title} id={IDS[index]} className="lg:flex lg:min-h-[50vh] lg:items-center">
                <div aria-hidden="true" className="mb-6 grid min-h-72 place-items-center overflow-hidden rounded-3xl bg-brand-100 px-5 py-12 lg:hidden">{pictures[picture]}</div>
                <div className="relative flex gap-5 sm:gap-7"><span className={`grid size-12 shrink-0 place-items-center rounded-full border-4 border-canvas transition-colors duration-500 ${index <= at ? "bg-brand text-white" : "bg-gray-200 text-ink max-lg:bg-brand max-lg:text-white"}`}><Icon aria-hidden="true" className="size-5" /></span>
                  <div className="max-w-md pt-1.5"><h3 className={`text-2xl font-semibold tracking-tight text-ink transition-transform duration-500 lg:text-3xl ${index === at ? "lg:translate-x-1" : ""}`}>{title}</h3><p className="mt-3 leading-7 text-ink-soft">{text}</p></div></div>
              </li>))}</ol>
          </div>
          <div aria-hidden="true" className="hidden lg:block"><div className="sticky top-[calc(50vh-15rem)] my-[calc(25vh-10rem)] h-[32rem] overflow-hidden rounded-3xl bg-brand-100">
            <span className="absolute -right-20 -top-20 size-72 rounded-full bg-brand-200" /><span className="absolute -bottom-16 -left-16 size-52 rounded-full bg-amber-200" />
            {SEEKER_STEPS.map(({ picture, title }, index) => <div key={title} className={`absolute inset-0 grid place-items-center transition duration-700 ${index === at ? "" : index < at ? "-translate-y-24 -rotate-6 opacity-0" : "translate-y-24 rotate-6 opacity-0"}`}><div className="w-full scale-110">{pictures[picture]}</div></div>)}
          </div></div>
        </div>
        <div className="mt-12 text-center lg:mt-4"><Link href="/how-it-works" className={buttonVariants({ variant: "outline" })}>See how it works</Link></div>
      </div>
    </section>
  );
}
