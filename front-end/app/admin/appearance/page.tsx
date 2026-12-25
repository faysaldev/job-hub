import type { Metadata } from "next";
import AppearancePage from "@/src/components/admin/AppearancePage";
export const metadata: Metadata = { title: "Appearance" };
export default function Page() { return <AppearancePage />; }
