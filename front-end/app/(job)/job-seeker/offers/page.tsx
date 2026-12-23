import type { Metadata } from "next";
import MyOffers from "@/src/components/talent/MyOffers";
export const metadata: Metadata = { title: "Offers to talk", robots: { index: false, follow: false } };
export default function Page() { return <MyOffers />; }
