import OfferAnswer from "@/src/components/applications/OfferAnswer";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your offer", robots: { index: false, follow: false } };
export default function Page() { return <OfferAnswer />; }
