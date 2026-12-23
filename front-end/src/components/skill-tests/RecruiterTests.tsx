"use client";
import Link from "next/link";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import TestManager from "./TestManager";
export default function RecruiterTests() {
  return <RecruiterLayout><div className="mx-auto max-w-4xl space-y-6 pb-12"><PageHeader kicker="Hiring" title="Skill tests">Write a test once, publish it, then send it to applicants from the <Link className="font-medium text-[#163B5C] underline" href="/recruiter/applicants">applicant list</Link>. JobHub marks it and shows you the score.</PageHeader><TestManager /></div></RecruiterLayout>;
}
