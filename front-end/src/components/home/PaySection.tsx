"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SalaryRange, { yearly } from "@/src/components/matching/SalaryRange";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import WordReveal from "@/src/components/motion/WordReveal";
import type { CategoryCount } from "@/src/components/home/HeroSection";
import { Button } from "@/src/components/ui/button";
import { jobWord } from "@/src/lib/jobPresentation";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";

/** The promise, and straight after it the proof: what jobs in a field pay, from the pay ranges employers gave. */
export default function PaySection({ categories }: { categories: CategoryCount[] }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), [field, setField] = useState(categories[0]?.id ?? "");
  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "400px" });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const { currentData: data, isError } = useGetSalaryInsightsQuery({ currency: "USD", category: field }, { skip: !near || !field });
  const pay = data?.overall, max = pay ? Math.max(pay.high, ...data.levels.map(({ high }) => high)) * 1.1 : 0;
  return (
    <section aria-label="Pay" className="bg-white py-24 sm:py-32"><div className="jh-container">
      <WordReveal className="mx-auto max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl sm:leading-[1.2]">You should know what a job pays before you apply, and hear where you stand after you do.</WordReveal>
      {categories.length > 0 && <div ref={box} className="mx-auto mt-14 grid max-w-4xl overflow-hidden rounded-3xl border border-line bg-white shadow-lg md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col bg-canvas p-7 sm:p-9"><h2 className="text-xl font-semibold tracking-tight text-ink">What does your field pay?</h2>
          <div role="group" aria-label="Field to see the pay of" className="mt-5 flex flex-wrap gap-2">{categories.slice(0, 6).map(({ id, name }) => <Button key={id} type="button" size="sm" variant={field === id ? "brand" : "outline"} aria-pressed={field === id} onClick={() => setField(id)}>{name}</Button>)}</div>
          <Link href="/salaries" className="mt-auto pt-8 text-sm font-semibold text-brand hover:underline">Look up any job title</Link></div>
        <div aria-live="polite" className="flex min-h-72 flex-col justify-center p-7 sm:p-9">
          {isError ? <p className="text-sm text-ink-soft">The pay figures could not be loaded. <Link href="/salaries" className="font-semibold text-brand hover:underline">Open the salary page</Link></p>
            : !data ? <div className="space-y-5"><Skeleton className="h-10 w-40" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" /></div>
              : !pay ? <p className="leading-7 text-ink-soft">There are not enough jobs in this field yet to give a fair figure. Each job still shows its own pay.</p>
                : <div key={field} className="jh-rise"><p className="text-sm text-ink-soft">The middle, from {pay.jobs} jobs</p><p className="mt-1 mb-6 text-4xl font-semibold tracking-tight text-ink">{yearly(pay.median, "USD")}<span className="text-base font-medium text-ink-soft"> a year</span></p>
                  <SalaryRange pay={pay} currency="USD" max={max} />
                  {data.levels.length > 0 && <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">{data.levels.slice(0, 3).map((row) => <div key={row.level} className="flex justify-between gap-4"><dt className="text-ink-soft">{jobWord(row.level)} level</dt><dd className="font-semibold text-ink">{yearly(row.median, "USD")}</dd></div>)}</dl>}</div>}
        </div></div>}
    </div></section>
  );
}
