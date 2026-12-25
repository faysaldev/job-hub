"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, Search, Users } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import Pager from "@/src/components/matching/Pager";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import { Stars } from "@/src/components/reviews/Stars";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { FUNDING_STAGES, type FundingStage } from "@/src/lib/companyInsights";
import { INDUSTRIES } from "@/src/lib/profileRules";
import { useGetAllCompaniesQuery } from "@/src/redux/features/company/companyApi";

const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

function CompanyCard({ company }: { company: any }) {
  return (
    <Link href={`/company/${company._id}`} className="group flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center gap-3.5"><CompanyLogo name={company.companyName} src={company.companyLogo} className="size-12" />
        <div className="min-w-0"><h3 className="flex items-center gap-1.5 font-semibold text-ink group-hover:text-brand"><span className="truncate">{company.companyName}</span>{company.verification?.status === "verified" && <BadgeCheck role="img" aria-label="Verified" className="size-4.5 shrink-0 text-brand" />}</h3>
          {company.industries && <p className="truncate text-sm text-ink-soft">{company.industries}</p>}</div></div>
      {(company.reviewStats?.reviews > 0 || company.startup) && <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        {company.reviewStats?.reviews > 0 && <span className="inline-flex items-center gap-1.5"><Stars value={company.reviewStats.average || 0} size={14} />{company.reviewStats.average?.toFixed(1)} ({company.reviewStats.reviews} {company.reviewStats.reviews === 1 ? "review" : "reviews"})</span>}
        {company.startup && <Badge variant="secondary">Startup · {FUNDING_STAGES[company.startup.stage as FundingStage]}</Badge>}</div>}
      {company.description && <p className="mt-4 line-clamp-2 text-sm leading-6 text-ink-soft">{company.description}</p>}
      <ul className="mt-4 mb-5 space-y-2 text-sm text-ink-soft">
        {company.companyLocation && <li className="flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 shrink-0 text-gray-400" /><span className="truncate">{company.companyLocation}</span></li>}
        {company.companySize && <li className="flex items-center gap-2"><Users aria-hidden="true" className="size-4 shrink-0 text-gray-400" />{company.companySize} employees</li>}
      </ul>
      <p className="mt-auto flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-ink"><span className={company.openJobs ? "" : "font-normal text-ink-soft"}>{company.openJobs ? `${company.openJobs} open ${company.openJobs === 1 ? "job" : "jobs"}` : "No open jobs"}</span><ArrowRight aria-hidden="true" className="size-4 text-brand transition group-hover:translate-x-1" /></p>
    </Link>
  );
}

/** `first` is the unfiltered first page, read on the server. */
const CompaniesPage = ({ first }: { first?: unknown }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm);
  const [industryFilter, setIndustryFilter] = useState("all");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [startupFilter, setStartupFilter] = useState("");
  // A new filter starts again at page 1.
  const filterKey = [debouncedSearch, industryFilter, sizeFilter, startupFilter].join("|");
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;

  const { currentData, isFetching: fetching, isError: failed, refetch } = useGetAllCompaniesQuery({
    search: debouncedSearch,
    industries: industryFilter !== "all" ? industryFilter : undefined,
    companySize: sizeFilter !== "all" ? sizeFilter : undefined,
    startup: startupFilter || undefined,
    page,
    limit: 12,
  });

  const untouched = page === 1 && !debouncedSearch && industryFilter === "all" && sizeFilter === "all" && !startupFilter;
  const response = currentData ?? (untouched && first ? { data: first } as NonNullable<typeof currentData> : undefined);
  const isFetching = fetching && !response, isError = failed && !response;
  const companies = response?.data?.companies || [];
  const total = response?.data?.pagination?.total ?? companies.length;

  const filtered = !!(searchTerm || startupFilter) || industryFilter !== "all" || sizeFilter !== "all";
  const clear = () => { setSearchTerm(""); setIndustryFilter("all"); setSizeFilter("all"); setStartupFilter(""); };
  return (
    <PublicPage className="bg-canvas">
      <PageHero title={<>See what a <Mark>company</Mark> is like first</>}>Compare open jobs, team sizes and what people say about working there.</PageHero>
      <div className="jh-container pb-20">
        <div role="search" className="relative z-10 -mt-14 grid gap-3 rounded-3xl border border-line bg-white p-4 shadow-lg sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="relative"><Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" /><Input placeholder="Company name or place" aria-label="Search companies" className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
          <NativeSelect aria-label="Filter by industry" value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)}><option value="all">All industries</option>{INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}</NativeSelect>
          <NativeSelect aria-label="Filter by company size" value={sizeFilter} onChange={(e) => setSizeFilter(e.target.value)}><option value="all">All sizes</option>{SIZES.map((s) => <option key={s} value={s}>{s} employees</option>)}</NativeSelect>
          <NativeSelect aria-label="Filter by startup stage" value={startupFilter} onChange={(e) => setStartupFilter(e.target.value)}><option value="">Startups and others</option><option value="any">All startups</option>{Object.entries(FUNDING_STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect>
        </div>
        <div className="mt-10 mb-6 flex min-h-9 items-center justify-between gap-4"><h2 aria-live="polite" className="text-xl font-semibold text-ink">{isFetching ? "Loading companies" : isError ? "Companies" : `${total} ${total === 1 ? "company" : "companies"}`}</h2>{filtered && <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button>}</div>
        {isFetching ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-60" />)}</div>
          : isError ? <ErrorState description="Company profiles could not be loaded." onRetry={() => void refetch()} />
            : companies.length > 0 ? <><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{companies.map((company: any, index: number) => <div key={company._id} className="jh-rise" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}><CompanyCard company={company} /></div>)}</div>
              <div className="mt-6"><Pager pagination={response?.data?.pagination} busy={isFetching} onPage={(next) => setPaging({ key: filterKey, page: next })} /></div></>
              : <EmptyState title="No companies found" description="Try another name or fewer filters.">{filtered && <Button variant="outline" onClick={clear}>Clear filters</Button>}</EmptyState>}
      </div>
    </PublicPage>
  );
};

export default CompaniesPage;
