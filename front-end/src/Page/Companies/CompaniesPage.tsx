"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, MapPin, Search, Users, X } from "lucide-react";
import CompanyCover from "@/src/components/common/CompanyCover";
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
import { FUNDING_STAGES, type FundingStage } from "@/src/lib/companyInsights";
import { COMPANY_SIZES, companyFilters, companyPath, companyRequest, readCompanySearch, type CompanySearch } from "@/src/lib/companySearch";
import { INDUSTRIES } from "@/src/lib/profileRules";
import { useGetAllCompaniesQuery } from "@/src/redux/features/company/companyApi";

function CompanyCard({ company }: { company: any }) {
  const reviews = company.reviewStats?.reviews || 0;
  return (
    <Link href={`/company/${company._id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg">
      <CompanyCover name={company.companyName} className="h-20" />
      <div className="flex flex-1 flex-col px-6 pb-5">
        <div className="flex items-end justify-between gap-3"><CompanyLogo name={company.companyName} src={company.companyLogo} className="relative -mt-8 size-16 rounded-2xl text-2xl ring-4 ring-white" />
          {company.openJobs > 0 && <Badge variant="brand">{company.openJobs} open {company.openJobs === 1 ? "job" : "jobs"}</Badge>}</div>
        <h3 className="mt-3.5 flex items-center gap-1.5 text-lg font-semibold tracking-tight text-ink group-hover:text-brand"><span className="truncate">{company.companyName}</span>{company.verification?.status === "verified" && <BadgeCheck role="img" aria-label="Verified" className="size-5 shrink-0 text-brand" />}</h3>
        {company.industries && <p className="truncate text-sm text-ink-soft">{company.industries}</p>}
        {(reviews > 0 || company.startup) && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          {reviews > 0 && <span className="inline-flex items-center gap-1.5"><Stars value={company.reviewStats.average || 0} size={14} /><span className="font-medium text-ink">{company.reviewStats.average?.toFixed(1)}</span>({reviews} {reviews === 1 ? "review" : "reviews"})</span>}
          {company.startup && <Badge variant="secondary">Startup · {FUNDING_STAGES[company.startup.stage as FundingStage]}</Badge>}</div>}
        {company.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink-soft">{company.description}</p>}
        <ul className="mt-4 mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
          {company.companyLocation && <li className="flex min-w-0 items-center gap-1.5"><MapPin aria-hidden="true" className="size-4 shrink-0 text-gray-400" /><span className="truncate">{company.companyLocation}</span></li>}
          {company.companySize && <li className="flex items-center gap-1.5"><Users aria-hidden="true" className="size-4 shrink-0 text-gray-400" />{company.companySize} employees</li>}
        </ul>
        <p className="mt-auto flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-ink">View company<ArrowRight aria-hidden="true" className="size-4 text-brand transition group-hover:translate-x-1" /></p>
      </div>
    </Link>
  );
}

/** `first` is the answer to one search, read on the server. `key` says for which. */
const CompaniesPage = ({ first }: { first?: { key: string; data: unknown } }) => {
  const params = useSearchParams(), search = useMemo(() => readCompanySearch(params), [params]);
  const [words, setWords] = useState(search.q);
  useEffect(() => setWords(search.q), [search.q]);
  // The address holds the search, as on the job page, so Back and shared links work.
  const update = useCallback((change: Partial<CompanySearch>) => {
    const next = companyPath({ ...readCompanySearch(new URLSearchParams(window.location.search)), page: 1, ...change });
    if (next !== window.location.pathname + window.location.search) window.history.pushState(null, "", next);
  }, []);
  const { currentData, isFetching: fetching, isError: failed, refetch } = useGetAllCompaniesQuery(companyRequest(search));
  const response = currentData ?? (first?.key === companyPath(search) ? { data: first.data } as NonNullable<typeof currentData> : undefined);
  const isFetching = fetching && !response, isError = failed && !response;
  const companies = response?.data?.companies || [];
  const total = response?.data?.pagination?.total ?? companies.length;
  const active = companyFilters(search), clear = () => { setWords(""); window.history.pushState(null, "", "/companies"); };
  const select = "h-10 w-auto max-w-full rounded-(--jh-button-radius)";
  return (
    <PublicPage className="bg-canvas">
      <PageHero title={<>See what a <Mark>company</Mark> is like first</>}>Compare open jobs, team sizes and what people say about working there.</PageHero>
      <div className="jh-container pb-20">
        <form role="search" onSubmit={(event) => { event.preventDefault(); update({ q: words.trim() }); }} className="jh-search relative z-10 mx-auto -mt-14 flex max-w-2xl items-center gap-2 rounded-(--jh-button-radius) border border-line bg-white p-2 shadow-lg">
          <Search aria-hidden="true" className="ml-3 size-4.5 shrink-0 text-ink-soft" /><Input type="search" placeholder="Company name or place" aria-label="Search companies" maxLength={120} className="flex-1 bg-transparent px-1 shadow-none" value={words} onChange={(event) => setWords(event.target.value)} /><Button type="submit">Search</Button></form>
        <div className="mt-10 mb-5 flex flex-wrap items-center gap-3">
          <h2 aria-live="polite" className="mr-auto text-lg font-semibold text-ink max-lg:w-full">{isFetching ? "Loading companies" : isError ? "Companies" : `${total} ${total === 1 ? "company" : "companies"}`}</h2>
          <NativeSelect aria-label="Filter by industry" className={select} value={search.industry} onChange={(event) => update({ industry: event.target.value })}><option value="">All industries</option>{INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry}</option>)}</NativeSelect>
          <NativeSelect aria-label="Filter by company size" className={select} value={search.size} onChange={(event) => update({ size: event.target.value })}><option value="">All sizes</option>{COMPANY_SIZES.map((size) => <option key={size} value={size}>{size} employees</option>)}</NativeSelect>
          <NativeSelect aria-label="Filter by startup stage" className={select} value={search.startup} onChange={(event) => update({ startup: event.target.value })}><option value="">Startups and others</option><option value="any">All startups</option>{Object.entries(FUNDING_STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect>
        </div>
        {active.length > 0 && <ul aria-label="Active filters" className="mb-6 flex flex-wrap items-center gap-2">
          {active.map(({ key, label }) => <li key={key}><button type="button" onClick={() => update({ [key]: "" })} aria-label={`Remove filter ${label}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-100">{label}<X aria-hidden="true" className="size-3.5" /></button></li>)}
          <li><button type="button" onClick={clear} className="px-2 text-sm font-semibold text-brand hover:underline">Clear filters</button></li></ul>}
        {isFetching ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-72" />)}</div>
          : isError ? <ErrorState description="Company profiles could not be loaded." onRetry={() => void refetch()} />
            : companies.length > 0 ? <><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{companies.map((company: any, index: number) => <div key={company._id} className="jh-rise" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}><CompanyCard company={company} /></div>)}</div>
              <div className="mt-6"><Pager pagination={response?.data?.pagination} busy={isFetching} onPage={(page) => update({ page })} /></div></>
              : <EmptyState title="No companies found" description="Try another name or fewer filters.">{active.length > 0 && <Button variant="outline" onClick={clear}>Clear filters</Button>}</EmptyState>}
      </div>
    </PublicPage>
  );
};

export default CompaniesPage;
