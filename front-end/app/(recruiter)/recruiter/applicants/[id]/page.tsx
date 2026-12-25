import type { Metadata } from "next";
import ApplicantPage from "@/src/components/hiring/ApplicantDetails";
export const metadata: Metadata = { title: "Applicant", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ApplicantPage key={id} id={id} />; }
