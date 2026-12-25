import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import Logo from "@/src/components/common/Logo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import JobRow from "@/src/components/jobs/JobRow";
import { Rows } from "@/src/components/public/blocks";
import { VerifiedBadge } from "@/src/components/public/CompanyTile";
import { buttonVariants } from "@/src/components/ui/button";
interface PublicCompany { _id: string; companyName?: string; companyLogo?: string; careersHeadline?: string; careersDescription?: string;
  companyLocation?: string; website?: string; verification?: { status?: string } }
interface PublicJob { _id: string; title: string; type: string; skills?: string[]; location: string; locationType: string; salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string; applicationDeadline: string }
interface PageInfo { company: PublicCompany; jobs: PublicJob[] }
const getCareers = async (slug: string): Promise<PageInfo | null> => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const api = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001").replace(/\/$/, "");
  try { const res = await fetch(`${api}/api/v1/recruiter-company/careers/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null; const body = await res.json(); return body.data as PageInfo;
  } catch { return null; }
};
export async function generateMetadata({params}: {params: Promise<{slug:string}>}): Promise<Metadata> {
  const {slug} = await params; const data = await getCareers(slug);
  return { title: data ? `Careers at ${data.company.companyName || "Company"}` : "Careers page unavailable",
    description: data?.company.careersDescription?.slice(0,155) || "Explore current career opportunities.",
    robots: { index: Boolean(data), follow: true } };
}
export default async function Page({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params; const data = await getCareers(slug); if (!data) notFound();
  const {company,jobs} = data, name = company.companyName || "Company";
  // The company's own page: its name and words lead, and JobHub only signs at the bottom.
  return <div className="flex min-h-screen flex-col bg-canvas">
    <header className="bg-brand text-white"><div className="jh-container flex flex-col gap-10 pt-7 pb-14 sm:gap-14 sm:pb-18">
      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><CompanyLogo name={name} src={company.companyLogo} className="size-11" /><p className="min-w-0 text-lg font-bold wrap-break-word">{name}</p>{company.verification?.status === "verified" && <VerifiedBadge />}</div>
        {company.website && /^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost", className: "border border-white/50 text-white hover:bg-white/10" })}><ExternalLink />Visit website</a>}</div>
      <div className="flex max-w-190 flex-col gap-4.5"><h1 className="text-headline leading-[1.1] font-bold tracking-[-.04em] text-balance wrap-break-word sm:text-poster">{company.careersHeadline || `Work with ${name}`}</h1>
        {company.careersDescription && <p className="max-w-150 text-lg leading-relaxed whitespace-pre-wrap">{company.careersDescription}</p>}</div></div></header>
    <main id="main-content" className="flex-1"><section aria-labelledby="open-jobs" className="jh-container flex flex-col gap-8 py-14">
      <h2 id="open-jobs" className="text-group font-bold tracking-[-.015em] text-ink">{jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "job" : "jobs"}` : "Open jobs"}</h2>
      {jobs.length ? <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><Rows label="Open jobs" className="*:py-5.5 *:first:pt-0 *:last:pb-0">{jobs.map((job) => <li key={job._id}><JobRow job={job} company={name} logo={company.companyLogo} /></li>)}</Rows></div>
        : <EmptyState title="No open jobs at the moment" description="Come back later to see new ones." />}</section></main>
    <footer className="jh-container flex items-center gap-2 pb-10 text-note text-ink-soft">Careers page by<Logo /></footer>
  </div>;
}
