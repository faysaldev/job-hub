import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import JobSeekerProfile from "@/src/components/JobSeeker/JobSeekerProfile";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit profile", robots: { index: false, follow: false } };
export default function Page() { return <JobSeekerLayout><JobSeekerProfile /></JobSeekerLayout>; }
