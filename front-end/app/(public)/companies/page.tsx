import CompaniesPage from "@/src/Page/Companies/CompaniesPage";
import { publicData } from "@/src/lib/publicMetadata";
import { Metadata } from "next";
import { companyPath, companyRequest, readCompanySearch } from "@/src/lib/companySearch";

export const metadata: Metadata = {
  title: "Top Companies & Employers",
  description:
    "Explore leading companies and organizations hiring on JobHub. Discover company cultures, sizes, and open positions at top employers worldwide.",
  keywords: [
    "companies",
    "employers",
    "company profiles",
    "hire talent",
    "JobHub",
    "recruitment",
    "industry leaders",
    "top workplaces",
  ],
};

export default async function Companies({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Reading the address also means built on request: the API may be offline during the build.
  const asked = await searchParams, search = readCompanySearch({ get: (name) => [asked[name]].flat()[0] ?? null });
  const query = new URLSearchParams(Object.entries(companyRequest(search)).flatMap(([name, value]) => value ? [[name, String(value)]] : []));
  const data = await publicData("recruiter-company/all?" + query);
  return <CompaniesPage first={data ? { key: companyPath(search), data } : undefined} />;
}
