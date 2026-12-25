import type { Metadata } from "next";
import { BadgeCheck, Globe, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import JobTile from "@/src/components/jobs/JobTile";
import DetailHeader, { Fact } from "@/src/components/public/DetailHeader";
import PublicPage from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { notFound } from "next/navigation";
interface PublicCompany { _id: string; companyName?: string; companyLogo?: string; careersHeadline?: string; careersDescription?: string;
  companyLocation?: string; website?: string; verification?: { status?: string } }
interface PublicJob { _id: string; title: string; type: string; location: string; locationType: string; salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string; applicationDeadline: string }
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
  const {company,jobs} = data;
  return <PublicPage className="bg-canvas">
    <DetailHeader back={{ href: "/companies", label: "All companies" }} title={company.careersHeadline || `Work with ${company.companyName}`} subtitle={company.careersHeadline ? company.companyName : undefined}
      picture={<CompanyLogo name={company.companyName || "Company"} src={company.companyLogo} className="size-20 text-3xl" />} facts={company.companyLocation && <Fact icon={MapPin}>{company.companyLocation}</Fact>}
      badges={company.verification?.status === "verified" && <Badge variant="brand"><BadgeCheck />Verified company</Badge>} actions={company.website && /^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}><Globe />Company website</a>}>
      {company.careersDescription && <p className="mt-6 max-w-3xl whitespace-pre-wrap leading-7 text-ink-soft">{company.careersDescription}</p>}</DetailHeader>
    <section aria-labelledby="open-jobs" className="jh-container py-12"><h2 id="open-jobs" className="mb-6 text-2xl font-semibold text-ink">{jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "job" : "jobs"}` : "Open jobs"}</h2>
      {!jobs.length && <EmptyState title="No open jobs at the moment" description="Come back later to see new ones." />}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{jobs.map((job) => <JobTile key={job._id} job={{ ...job, company: { companyName: company.companyName || "Company", companyLogo: company.companyLogo } }} />)}</div></section></PublicPage>;
}
