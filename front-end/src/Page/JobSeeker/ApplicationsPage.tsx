"use client";
import Link from "next/link";
import { Search } from "lucide-react";
import CandidateOffers from "@/src/components/hiring/CandidateOffers";
import AppliedJobs from "@/src/components/JobSeeker/AppliedJobs";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";

export default function SeekerApplicationsPage() {
  return <JobSeekerLayout><div className="space-y-6">
    <PageHeader kicker="Your applications" title="My applications" action={<Button asChild><Link href="/job"><Search />Find jobs</Link></Button>}>Where each one stands, and what the employer told you.</PageHeader>
    <CandidateOffers /><AppliedJobs /></div></JobSeekerLayout>;
}
