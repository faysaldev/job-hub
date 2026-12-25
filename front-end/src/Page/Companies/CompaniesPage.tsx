"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { tileGrid } from "@/src/components/jobs/JobTile";
import Pager from "@/src/components/matching/Pager";
import { Intro } from "@/src/components/public/blocks";
import CompanyTile from "@/src/components/public/CompanyTile";
import PublicPage from "@/src/components/public/PublicPage";
import SearchFrame, { IconField } from "@/src/components/public/SearchFrame";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { NativeSelect } from "@/src/components/ui/native-select";
import { FUNDING_STAGES } from "@/src/lib/companyInsights";
import { COMPANY_SIZES, companyFilters, companyPath, companyRequest, readCompanySearch, type CompanySearch } from "@/src/lib/companySearch";
import { peopleText } from "@/src/lib/jobSearch";
import { INDUSTRIES } from "@/src/lib/profileRules";
import { useGetAllCompaniesQuery } from "@/src/redux/features/company/companyApi";
import type { DiscoveryCompany } from "@/src/redux/features/generals/generalsApi";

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
  const companies = (response?.data?.companies || []) as DiscoveryCompany[];
  const total = response?.data?.pagination?.total ?? companies.length;
  const active = companyFilters(search), clear = () => { setWords(""); window.history.pushState(null, "", "/companies"); };
  return (
    <PublicPage className="bg-canvas">
      <Intro title="Find a company you would join" text="Read what people say, see the open jobs and follow the ones you like.">
        <SearchFrame label="Search companies" onSubmit={() => update({ q: words.trim() })} className="mt-3.5 max-w-225">
          <IconField icon={Search} label="Company name" type="search" maxLength={120} value={words} onChange={(event) => setWords(event.target.value)} className="flex-[2_1_220px]" />
          <NativeSelect aria-label="Industry" className="flex-[1_1_160px] sm:w-auto" value={search.industry} onChange={(event) => update({ industry: event.target.value })}><option value="">All industries</option>{INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry}</option>)}</NativeSelect>
          <NativeSelect aria-label="Company size" className="flex-[1_1_130px] sm:w-auto" value={search.size} onChange={(event) => update({ size: event.target.value })}><option value="">Any size</option>{COMPANY_SIZES.map((size) => <option key={size} value={size}>{peopleText(size)}</option>)}</NativeSelect>
          <Button size="lg" type="submit">Search</Button></SearchFrame>
      </Intro>
      <section aria-label="Companies" className="pt-10 pb-18"><div className="jh-container flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 aria-live="polite" className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">{isFetching ? "Loading companies" : isError ? "Companies" : `${total} ${total === 1 ? "company" : "companies"}`}</h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5"><label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><Checkbox checked={!!search.hiring} onCheckedChange={() => update({ hiring: search.hiring ? "" : "true" })} />With open jobs only</label>
            <NativeSelect aria-label="Startup stage" className="w-auto" value={search.startup} onChange={(event) => update({ startup: event.target.value })}><option value="">Startups and others</option><option value="any">All startups</option>{Object.entries(FUNDING_STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></div></div>
        {active.length > 0 && <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
          {active.map(({ key, label }) => <li key={key}><button type="button" onClick={() => update({ [key]: "" })} aria-label={`Remove filter ${label}`} className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-brand-200 bg-brand-100 px-3 text-note font-bold text-brand-700 transition-colors hover:border-brand-300">{label}<X aria-hidden="true" className="size-3.5" /></button></li>)}
          <li><button type="button" onClick={clear} className="cursor-pointer px-2 text-sm font-bold text-brand-700 hover:underline">Clear all</button></li></ul>}
        {isFetching ? <div className={tileGrid}>{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-88" />)}</div>
          : isError ? <ErrorState description="Company profiles could not be loaded." onRetry={() => void refetch()} />
            : companies.length > 0 ? <><ul className={tileGrid}>{companies.map((company) => <li key={company._id}><CompanyTile company={company} /></li>)}</ul>
              <Pager pagination={response?.data?.pagination} busy={isFetching} onPage={(page) => update({ page })} /></>
              : <EmptyState title="No companies found" description="Try another name or fewer filters.">{active.length + Number(!!search.hiring) > 0 && <Button variant="outline" onClick={clear}>Clear all filters</Button>}</EmptyState>}
      </div></section>
    </PublicPage>
  );
};

export default CompaniesPage;
