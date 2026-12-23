"use client";
import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { waitingTime } from "@/src/lib/companyInsights";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
const row = "flex items-center gap-2 rounded-2xl bg-[#F6F8FB] px-4 py-3";
/** Rating and usual reply time on a job page. Says nothing when there is nothing to say. */
export default function CompanyInsights({ companyId, stats }: { companyId: string; stats?: { average: number | null; reviews: number } }) {
  const { data: reply } = useGetReplyTimeQuery(companyId);
  return <>{!!stats?.reviews && <Link href={`/company/${companyId}#reviews`} className={`${row} underline-offset-2 hover:underline`}><Star aria-hidden="true" className="h-4 w-4 fill-amber-400 text-amber-400" />
    {stats.average?.toFixed(1)} from {stats.reviews} {stats.reviews === 1 ? "review" : "reviews"}</Link>}
    {reply && <div className={row}><Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-[#163B5C]" /><span>Usually replies in {waitingTime(reply.medianHours)}{reply.replyPercent !== null && ` · answers ${reply.replyPercent}% of applications`}</span></div>}</>;
}
