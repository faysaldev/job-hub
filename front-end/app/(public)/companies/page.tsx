import CompaniesPage from "@/src/Page/Companies/CompaniesPage";
import { publicData } from "@/src/lib/publicMetadata";
import { Metadata } from "next";
import { connection } from "next/server";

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

export default async function Companies() {
  await connection(); // Built on request: the API may be offline during the build.
  return <CompaniesPage first={await publicData("recruiter-company/all?page=1&limit=12") ?? undefined} />;
}
