import type { Metadata } from "next";
import CompanyReferrals from "@/src/components/referrals/CompanyReferrals";
export const metadata: Metadata = { title: "Referrals", robots: { index: false, follow: false } };
export default function Page() { return <CompanyReferrals />; }
