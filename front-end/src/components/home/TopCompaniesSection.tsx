import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import CompanyCover from "@/src/components/common/CompanyCover";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import Slider from "@/src/components/public/Slider";
import { Stars } from "@/src/components/reviews/Stars";
import { buttonVariants } from "@/src/components/ui/button";
import type { DiscoveryCompany } from "@/src/redux/features/generals/generalsApi";

export default function TopCompaniesSection({ companies }: { companies: DiscoveryCompany[] }) {
  if (!companies.length) return null;
  const rated = companies.some(({ reviewStats }) => reviewStats?.reviews);
  return (
    <section className="overflow-hidden bg-white py-20 sm:py-28" aria-labelledby="companies-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="companies-heading" title={rated ? "Companies people rate highly" : "Companies hiring now"} className="mb-8">{rated ? "Ordered by reviews from people who worked there, then by open jobs." : "Ordered by how many jobs they have open."}</SectionHeading></Reveal>
        <Reveal><Slider label="Companies">
          {companies.map(({ _id, companyName, companyLogo, industries, companyLocation, openJobs, reviewStats, verification }) => (
            <article key={_id} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <CompanyCover name={companyName} className="-mx-6 -mt-6 h-24" /><CompanyLogo name={companyName} src={companyLogo} className="relative -mt-8 size-16 rounded-2xl text-2xl ring-4 ring-white" />
              <h3 className="mt-5 flex items-center gap-1.5 text-lg font-semibold text-ink"><span className="truncate">{companyName}</span>{verification?.status === "verified" && <BadgeCheck role="img" aria-label="Verified" className="size-5 shrink-0 text-brand" />}</h3>
              {industries && <p className="mt-0.5 truncate text-sm text-ink-soft">{industries}</p>}
              {!!reviewStats?.reviews && <p className="mt-3 flex items-center gap-2 text-sm text-ink"><Stars value={reviewStats.average || 0} size={15} />{reviewStats.average?.toFixed(1)} <span className="text-ink-soft">({reviewStats.reviews})</span></p>}
              {companyLocation && <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-soft"><MapPin aria-hidden="true" className="size-4 shrink-0 text-gray-400" /><span className="truncate">{companyLocation}</span></p>}
              <div className="mt-auto flex items-center justify-between gap-3 pt-6"><span className="text-sm font-medium text-ink">{openJobs ? `${openJobs} open ${openJobs === 1 ? "job" : "jobs"}` : "No open jobs"}</span>
                <Link href={`/company/${_id}`} aria-label={`View ${companyName}`} className={buttonVariants({ size: "sm" })}>View</Link></div>
            </article>
          ))}
        </Slider></Reveal>
        <div className="mt-6 text-center"><Link href="/companies" className={buttonVariants({ variant: "link" })}>See all companies</Link></div>
      </div>
    </section>
  );
}
