"use client";
import Link from "next/link";
import { Search } from "lucide-react";
import AppliedJobs from "@/src/components/JobSeeker/AppliedJobs";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";

export default function SeekerApplicationsPage() {
  return <JobSeekerLayout><div className="flex flex-col gap-6">
    <PageHeader title="My applications" action={<Button asChild><Link href="/job"><Search />Find jobs</Link></Button>}>Where each one stands, and what the employer said.</PageHeader><AppliedJobs /></div></JobSeekerLayout>;
}
