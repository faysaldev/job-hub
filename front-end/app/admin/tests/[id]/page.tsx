import type { Metadata } from "next";
import TestEditor from "@/src/components/skill-tests/TestEditor";
export const metadata: Metadata = { title: "Write a skill test", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <TestEditor key={id} id={id} base="/admin/tests" />; }
