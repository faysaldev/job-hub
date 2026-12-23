import type { Metadata } from "next";
import TakeTest from "@/src/components/skill-tests/TakeTest";
export const metadata: Metadata = { title: "Skill test", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <TakeTest id={(await params).id} />; }
