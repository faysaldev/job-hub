import type { Metadata } from "next";
import RecommendedJobs from "@/src/components/matching/RecommendedJobs";
export const metadata: Metadata = { title: "Jobs for you", robots: { index: false, follow: false } };
export default function Page() { return <RecommendedJobs />; }
