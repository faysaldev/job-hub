import type { Metadata } from "next";
import MyReferrals from "@/src/components/referrals/MyReferrals";
export const metadata: Metadata = { title: "Referrals", robots: { index: false, follow: false } };
export default function Page() { return <MyReferrals />; }
