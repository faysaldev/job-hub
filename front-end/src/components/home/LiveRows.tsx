import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import Marquee from "@/src/components/motion/Marquee";
import type { CategoryCount } from "@/src/components/home/HeroSection";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

/** Open jobs, fields and places from the live figures. Nothing here is written by hand. */
export default function LiveRows({ jobs, categories, places }: { jobs: DiscoveryJob[]; categories: CategoryCount[]; places: Array<{ name: string; count: number }> }) {
  const link = "mx-3 inline-flex items-center gap-3 whitespace-nowrap rounded-full px-3 py-2 font-semibold";
  const jobItems = jobs.map((job) => <Link key={job._id} href={`/job/${job._id}`} className={`${link} text-white hover:bg-white/10`}><CompanyLogo name={job.company?.companyName || "?"} src={job.company?.companyLogo} className="size-8 rounded-full text-sm" />{job.title}<span className="font-normal text-white/75">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}</span></Link>);
  const count = (value: number) => <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand-700">{value}</span>;
  const more = [
    ...categories.map(({ id, name, count: open }) => <Link key={id} href={`/job?category=${encodeURIComponent(id)}`} className={`${link} text-white hover:bg-white/10`}>{name}{count(open)}</Link>),
    ...places.map(({ name, count: open }) => <Link key={name} href={`/job?location=${encodeURIComponent(name)}`} className={`${link} text-white hover:bg-white/10`}><MapPin aria-hidden="true" className="size-4" />{name}{count(open)}</Link>),
    <Link key="remote" href="/job?work=remote" className={`${link} text-white hover:bg-white/10`}>Remote jobs<ArrowUpRight aria-hidden="true" className="size-4" /></Link>,
  ];
  return <Marquee label="Open right now" rows={[{ items: jobItems, className: "-mx-4 -rotate-1 bg-ink py-3" }, { items: more, className: "-mx-4 mt-2 rotate-1 bg-brand py-3" }]} />;
}
