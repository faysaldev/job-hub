import type { Metadata } from "next";
import TemplatesWorkspace from "@/src/components/hiring/TemplatesWorkspace";
export const metadata: Metadata = { title: "Message and job templates", robots: { index: false, follow: false } };
export default function Page() { return <TemplatesWorkspace />; }
