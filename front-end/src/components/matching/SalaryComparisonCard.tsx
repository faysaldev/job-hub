"use client";
import Link from "next/link";
import { Card } from "@/src/components/ui/card";
import { yearlyPay } from "@/src/lib/match";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";
import SalaryRange, { yearly } from "./SalaryRange";

type Job = { category?: string; subcategory?: string; country?: string; experienceLevel?: string; salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string };
/** How this job's pay compares with similar jobs. Not shown until there are enough of them. */
export default function SalaryComparisonCard({ job }: { job: Job }) {
  const currency = job.salaryCurrency || "USD";
  const own = yearlyPay(job.salaryMin, job.salaryMax, job.salaryPeriod);
  const { data } = useGetSalaryInsightsQuery({ currency, ...(job.category ? { category: job.category } : {}),
    ...(job.subcategory ? { subcategory: job.subcategory } : {}), ...(job.country ? { country: job.country } : {}) }, { skip: !job.subcategory });
  const level = data?.levels.find((row) => row.level === job.experienceLevel);
  const pay = level || data?.overall;
  if (!pay) return null;
  const difference = own ? Math.round(((own - pay.median) / pay.median) * 100) : null;
  return <Card className="jd-card gap-0 rounded-3xl border border-[#163B5C]/10 bg-white p-6 shadow-sm">
    <h3 className="text-lg font-black text-[#163B5C]">Pay for similar jobs</h3>
    <p className="mt-1 mb-5 text-sm text-[#516C83]">{pay.jobs} {level ? `${job.experienceLevel} level ` : ""}jobs on JobHub in the last 12 months. The middle is {yearly(pay.median, currency)} a year.</p>
    <SalaryRange pay={pay} currency={currency} max={Math.max(pay.high, own || 0) * 1.15} mark={own ?? undefined} />
    {difference !== null && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#163B5C]"><span className="h-3 w-1.5 rounded bg-amber-500" aria-hidden="true" />
      {Math.abs(difference) < 3 ? "This job pays about the same" : `This job pays ${Math.abs(difference)}% ${difference > 0 ? "more" : "less"}`}</p>}
    <Link href="/salaries" className="mt-4 text-sm font-bold text-[#163B5C] underline underline-offset-4">See all salaries</Link>
  </Card>;
}
