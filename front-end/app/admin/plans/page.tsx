import type { Metadata } from "next";
import AdminPlanManager from "@/src/components/billing/AdminPlanManager";
export const metadata: Metadata = { title: "Plans" };
export default function Page() { return <AdminPlanManager />; }
