import type { Metadata } from "next";
import AdminOverview from "@/src/components/admin/AdminOverview";
export const metadata: Metadata = { title: "Admin overview" };
export default function Page() { return <AdminOverview />; }
