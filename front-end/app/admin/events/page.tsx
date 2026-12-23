import type { Metadata } from "next";
import AdminEvents from "@/src/components/events/AdminEvents";
export const metadata: Metadata = { title: "Hiring events", robots: { index: false, follow: false } };
export default function Page() { return <AdminEvents />; }
