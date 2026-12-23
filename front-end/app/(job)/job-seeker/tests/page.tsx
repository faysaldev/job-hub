import type { Metadata } from "next";
import SeekerTests from "@/src/components/skill-tests/SeekerTests";
export const metadata: Metadata = { title: "Skill tests", robots: { index: false, follow: false } };
export default function Page() { return <SeekerTests />; }
