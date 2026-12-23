import type { Metadata } from "next";
import SalariesPage from "@/src/components/matching/SalariesPage";
export const metadata: Metadata = { title: "Salaries by role, country and level",
  description: "See what jobs paid in the last 12 months by role, country and experience level.", alternates: { canonical: "/salaries" } };
export default function Page() { return <SalariesPage />; }
