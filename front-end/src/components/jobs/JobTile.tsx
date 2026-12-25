import Link from "next/link";
import { Clock, House, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { AgoText } from "@/src/components/common/DateText";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import { Facts, Tags, Who } from "@/src/components/public/blocks";
import { buttonVariants } from "@/src/components/ui/button";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

/** A job at a glance, for grids. */
export default function JobTile({ job }: { job: DiscoveryJob }) {
  const company = job.company?.companyName || "Company name not given", posted = job.postedAt || job.createdAt;
  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-line-strong hover:shadow-lg sm:p-5.5">
      <div className="flex items-center justify-between gap-3"><Who small picture={<CompanyLogo name={company} src={job.company?.companyLogo} />} name={company} note={posted && <>Posted <AgoText value={posted} /></>} />
        <SaveJobButton icon jobId={job._id} title={job.title} /></div>
      <div className="flex flex-col gap-2"><h3 className="text-tile font-bold tracking-[-.01em] text-ink"><Link href={`/job/${job._id}`} className="hover:text-brand">{job.title}</Link></h3>
        <Facts items={[[MapPin, job.location || "Remote"], [House, jobWord(job.locationType)], [Clock, jobWord(job.type)]]} /></div>
      <Tags label="Skills" items={job.skills} max={3} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5"><p className="font-bold text-ink">{jobPay(job) || "Pay not given"}</p>
        <Link href={`/job/${job._id}`} aria-label={`View ${job.title} at ${company}`} className={buttonVariants({ variant: "outline" })}>View job</Link></div>
    </article>
  );
}
export const tileGrid = "grid gap-5 md:grid-cols-2 xl:grid-cols-3";
