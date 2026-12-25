"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Button } from "@/src/components/ui/button";
import TestManager from "./TestManager";
export default function RecruiterTests() {
  return <RecruiterLayout><div className="flex flex-col gap-6"><PageHeader title="Skill tests" action={<Button asChild><Link href="/recruiter/tests/new"><Plus />Write a test</Link></Button>}>Write a test once, then send it to applicants. JobHub marks it.</PageHeader><TestManager base="/recruiter/tests" canSend /></div></RecruiterLayout>;
}
