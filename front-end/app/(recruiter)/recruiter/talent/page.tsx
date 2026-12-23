import type { Metadata } from "next";
import TalentWorkspace from "@/src/components/talent/TalentWorkspace";
export const metadata: Metadata = { title: "Offers to talk", robots: { index: false, follow: false } };
export default function Page() { return <TalentWorkspace />; }
