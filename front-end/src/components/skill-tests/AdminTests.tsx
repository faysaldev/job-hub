"use client";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import TestManager from "./TestManager";
export default function AdminTests() {
  return <div className="max-w-4xl space-y-6"><PageHeader kicker="Administration" title="Skill tests">Any job seeker can take a published site test. Passing it puts a badge on their profile.</PageHeader><TestManager /></div>;
}
