import type { Metadata } from "next";
import AdminTests from "@/src/components/skill-tests/AdminTests";
export const metadata: Metadata = { title: "Site skill tests" };
export default function Page() { return <AdminTests />; }
