import { FUNDING_STAGES } from "@/src/lib/companyInsights";
import { peopleText } from "@/src/lib/jobSearch";
import { INDUSTRIES } from "@/src/lib/profileRules";

/** The address of the company list holds its search, as it does for jobs. */
export interface CompanySearch { q: string; industry: string; size: string; startup: string; hiring: string; page: number }
export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];
const known = (value: string | null, choices: readonly string[]) => value && choices.includes(value) ? value : "";

export const readCompanySearch = (params: Pick<URLSearchParams, "get">): CompanySearch => {
  const page = Number(params.get("page"));
  return { q: (params.get("q") || "").trim().slice(0, 120), industry: known(params.get("industry"), INDUSTRIES), size: known(params.get("size"), COMPANY_SIZES),
    startup: known(params.get("startup"), ["any", ...Object.keys(FUNDING_STAGES)]), hiring: params.get("hiring") === "true" ? "true" : "", page: Number.isInteger(page) && page > 0 && page <= 10000 ? page : 1 };
};
export const companyPath = ({ page, ...search }: CompanySearch) => {
  const query = new URLSearchParams(Object.entries(search).filter(([, value]) => value));
  if (page > 1) query.set("page", String(page));
  return query.size ? `/companies?${query}` : "/companies";
};
export const companyRequest = (search: CompanySearch) => ({ search: search.q, industries: search.industry || undefined, companySize: search.size || undefined, startup: search.startup || undefined, hiring: search.hiring || undefined, page: search.page, limit: 12 });
/** What narrows the list, by the part of the search that has to be emptied to remove it. */
export const companyFilters = (search: CompanySearch) => ([["q", search.q && `“${search.q}”`], ["industry", search.industry], ["size", search.size && peopleText(search.size)],
  ["startup", search.startup === "any" ? "All startups" : FUNDING_STAGES[search.startup as keyof typeof FUNDING_STAGES]]] as const).flatMap(([key, label]) => label ? [{ key, label }] : []);
