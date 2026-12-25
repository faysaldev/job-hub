import Link from "next/link";
import { BriefcaseBusiness, CircleDollarSign, Laptop, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { buttonVariants } from "@/src/components/ui/button";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

/** A job at a glance, for grids. */
export default function JobTile({ job }: { job: DiscoveryJob }) {
  const company = job.company?.companyName || "Company name not given";
  const facts = [
    { icon: MapPin, label: "Location", text: job.location || "Remote" },
    { icon: BriefcaseBusiness, label: "Job type", text: job.type?.replace("-", " ") },
    { icon: Laptop, label: "Workplace", text: job.locationType },
    { icon: CircleDollarSign, label: "Pay", text: job.salaryMin || job.salaryMax ? formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency) : undefined },
  ].filter((fact) => fact.text);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center gap-3"><CompanyLogo name={company} src={job.company?.companyLogo} /><p className="min-w-0 truncate text-sm font-medium text-ink-soft">{company}</p></div>
      <h3 className="mt-4 line-clamp-2 text-lg font-semibold tracking-tight text-ink">{job.title}</h3>
      <dl className="mt-3 mb-5 grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-ink-soft">
        {facts.map(({ icon: Icon, label, text }) => <div key={label} className="flex min-w-0 items-center gap-1.5"><dt className="sr-only">{label}</dt><Icon aria-hidden="true" className="size-4 shrink-0 text-gray-400" />
          <dd className={`truncate ${label === "Location" || label === "Pay" ? "" : "capitalize"}`}>{text}</dd></div>)}
      </dl>
      <Link href={`/job/${job._id}`} aria-label={`View ${job.title} at ${company}`} className={buttonVariants({ className: "mt-auto w-full" })}>View job</Link>
    </article>
  );
}
