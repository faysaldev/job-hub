"use client";
import Link from "next/link";
import { Panel, textLink } from "@/src/components/public/blocks";
import { yearlyPay } from "@/src/lib/match";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";
import SalaryRange, { payScale, yearly } from "./SalaryRange";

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
  const place = difference === null ? "" : Math.abs(difference) < 3 ? "about the same as the middle of similar jobs" : `${Math.abs(difference)}% ${difference > 0 ? "above" : "below"} the middle of similar jobs`;
  return <Panel title="Pay for similar jobs" note={`From ${pay.jobs} ${level ? `${job.experienceLevel} level ` : ""}job posts in the last 12 months`} action={<Link href="/salaries" className={`${textLink} text-sm`}>See all salaries</Link>}>
    <SalaryRange pay={pay} currency={currency} {...payScale([pay])} />
    <p className="text-field text-ink">{own ? `The middle of this job, ${yearly(own, currency)}, is ${place}.` : `The middle of similar jobs is ${yearly(pay.median, currency)} a year.`}</p>
  </Panel>;
}
