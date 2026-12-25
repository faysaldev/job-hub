import ApplicationDetails from "@/src/components/applications/ApplicationDetails";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Application", robots: { index: false, follow: false } };
export default function Page() { return <ApplicationDetails />; }
