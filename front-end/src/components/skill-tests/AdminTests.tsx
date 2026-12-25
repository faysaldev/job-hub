"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import TestManager from "./TestManager";
export default function AdminTests() {
  return <div className="flex flex-col gap-6"><PageHeader title="Skill tests" action={<Button asChild><Link href="/admin/tests/new"><Plus />Write a test</Link></Button>}>Any job seeker can take a published site test. Passing it puts a badge on their profile.</PageHeader><TestManager base="/admin/tests" /></div>;
}
