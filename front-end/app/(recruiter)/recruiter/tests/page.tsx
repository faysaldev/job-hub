import type { Metadata } from "next";
import RecruiterTests from "@/src/components/skill-tests/RecruiterTests";
export const metadata: Metadata = { title: "Skill tests", robots: { index: false, follow: false } };
export default function Page() { return <RecruiterTests />; }
