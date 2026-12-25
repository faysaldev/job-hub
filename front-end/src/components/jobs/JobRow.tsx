import type { ReactNode } from "react";
import Link from "next/link";
import { Building2, Check, House, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import { Facts, Tags } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { jobPay, jobWord, type PaidJob } from "@/src/lib/jobPresentation";

export interface RowJob extends PaidJob { _id: string; title: string; location?: string; locationType?: string; type?: string; skills?: string[]; isSponsored?: boolean }
/** One job in a list. The list itself is a single card with lines between the jobs. */
export default function JobRow({ job, company, logo, applied, extra, side, level: Heading = "h3" }: { job: RowJob; company: string; logo?: string; applied?: boolean; extra?: ReactNode; /** Takes the place of the pay and the buttons. */ side?: ReactNode; level?: "h2" | "h3" }) {
  return (
    <article className="flex flex-wrap items-center gap-x-5 gap-y-3.5">
      <CompanyLogo name={company} src={logo} className="size-13" />
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5 max-sm:flex-[1_1_220px]">
        <Heading className="text-lg leading-snug font-bold wrap-break-word text-ink"><Link href={`/job/${job._id}`} className="hover:text-brand">{job.title}</Link></Heading>
        <Facts items={[[Building2, company], [MapPin, job.location || "Remote"], [House, jobWord(job.locationType)]]} />
        <div className="flex flex-wrap items-center gap-1.5 empty:hidden"><Tags label="Skills" items={job.skills} max={4} />{job.isSponsored && <Badge variant="warning">Sponsored</Badge>}{extra}</div>
      </div>
      {side ?? <div className="flex flex-col items-start gap-2 max-sm:w-full"><p className="text-field font-bold text-ink">{jobPay(job) || "Pay not given"}</p>
        <div className="flex items-center gap-2">{applied ? <><Badge variant="success"><Check />You applied</Badge><Link href="/job-seeker/applications" className={buttonVariants({ variant: "outline" })}>Follow it</Link></>
          : <><SaveJobButton icon jobId={job._id} title={job.title} /><Link href={`/job/${job._id}`} aria-label={`View ${job.title} at ${company}`} className={buttonVariants({ variant: "outline" })}>View job</Link></>}</div></div>}
    </article>
  );
}
