import type { Metadata } from "next";
import SuggestedCandidates from "@/src/components/matching/SuggestedCandidates";
export const metadata: Metadata = { title: "Suggested candidates", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <SuggestedCandidates jobId={(await params).id} />; }
