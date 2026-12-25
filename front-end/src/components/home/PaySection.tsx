"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SalaryRange, { PayLevels, payScale, yearly } from "@/src/components/matching/SalaryRange";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { Band, Panel } from "@/src/components/public/blocks";
import type { CategoryCount } from "@/src/components/home/CategorySection";
import { buttonVariants } from "@/src/components/ui/button";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";

/** What jobs in the busiest field pay, from the ranges employers gave. Loaded when it is nearly on screen. */
export default function PaySection({ field }: { field?: CategoryCount }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "400px" });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const { currentData: data, isError } = useGetSalaryInsightsQuery({ currency: "USD", category: field?.id }, { skip: !near || !field });
  const pay = data?.overall, levels = data?.levels.slice(0, 3) ?? [], scale = pay && payScale([pay, ...levels]), empty = !field || isError || (data && !pay);
  return (
    <Band labelledBy="pay-heading"><div ref={box} className={`grid items-center gap-x-16 gap-y-8 ${empty ? "" : "lg:grid-cols-[5fr_6fr]"}`}>
      <div className="flex flex-col items-start gap-4.5"><h2 id="pay-heading" className="text-group font-bold tracking-[-.015em] text-balance text-ink sm:text-title sm:leading-[1.3]">Know what the job pays before you apply</h2>
        <p className="max-w-150 text-prose text-ink-soft">Pay on JobHub comes from real job posts of the last 12 months. Look up any title, place and level.</p><Link href="/salaries" className={buttonVariants()}>Look up a job title</Link></div>
      {!empty && <Panel>{!pay || !scale ? <div role="status" className="space-y-5"><span className="sr-only">Loading pay</span><Skeleton className="h-10 w-40" /><Skeleton className="h-3 w-full" /><Skeleton className="h-24 w-full" /></div>
        : <><div className="flex items-center justify-between gap-4"><div><h3 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">{field.name} jobs</h3><p className="text-note text-ink-soft">Middle pay for a year</p></div><p className="text-3xl font-bold tracking-[-.015em] text-ink">{yearly(pay.median, "USD")}</p></div>
          <SalaryRange pay={pay} currency="USD" {...scale} />{levels.length > 0 && <PayLevels levels={levels} currency="USD" scale={scale} />}</>}</Panel>}
    </div></Band>
  );
}
