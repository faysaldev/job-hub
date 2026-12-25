import type { Metadata } from "next";
import AdminEvents from "@/src/components/events/AdminEvents";
export const metadata: Metadata = { title: "Hiring events" };
export default function Page() { return <AdminEvents />; }
