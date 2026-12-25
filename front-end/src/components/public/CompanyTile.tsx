import Link from "next/link";
import { BadgeCheck, MapPin, Users } from "lucide-react";
import CompanyCover from "@/src/components/common/CompanyCover";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Facts } from "@/src/components/public/blocks";
import { Stars } from "@/src/components/reviews/Stars";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { openJobsText } from "@/src/lib/jobPresentation";
import { peopleText } from "@/src/lib/jobSearch";
import type { DiscoveryCompany } from "@/src/redux/features/generals/generalsApi";

export const VerifiedBadge = () => <Badge variant="brand"><BadgeCheck />Verified</Badge>;
/** A company at a glance, for grids. */
export default function CompanyTile({ company }: { company: DiscoveryCompany }) {
  const { _id, companyName: name, companyLogo, industries, companyLocation, companySize, description, openJobs = 0, reviewStats, verification } = company;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:border-line-strong hover:shadow-lg">
      <CompanyCover name={name} className="h-24" />
      <div className="flex flex-1 flex-col gap-3 px-5.5 pb-5.5">
        <span className="relative -mt-6.5 w-fit rounded-[calc(17px*var(--jh-corner))] border-4 border-white bg-white"><CompanyLogo name={name} src={companyLogo} className="size-14" /></span>
        <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><h3 className="min-w-0 text-tile font-bold wrap-break-word text-ink"><Link href={`/company/${_id}`} className="hover:text-brand">{name}</Link></h3>{verification?.status === "verified" && <VerifiedBadge />}</div>
          {industries && <p className="text-note text-ink-soft">{industries}</p>}</div>
        {!!reviewStats?.reviews && <p className="flex items-center gap-2 text-sm text-ink"><Stars value={reviewStats.average || 0} size={15} />{reviewStats.average?.toFixed(1)}<span className="text-ink-soft">from {reviewStats.reviews} {reviewStats.reviews === 1 ? "review" : "reviews"}</span></p>}
        {description && <p className="line-clamp-3 text-field text-ink-soft">{description}</p>}
        <Facts items={[[MapPin, companyLocation], [Users, peopleText(companySize)]]} />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5"><p className="text-field font-bold text-ink">{openJobsText(openJobs)}</p>
          <Link href={`/company/${_id}`} aria-label={`See ${name}`} className={buttonVariants({ variant: "outline" })}>See company</Link></div>
      </div>
    </article>
  );
}
