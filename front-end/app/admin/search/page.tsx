import type { Metadata } from "next";
import { Suspense } from "react";
import AdminSearch from "@/src/components/admin/AdminSearch";
export const metadata: Metadata = { title: "Search" };
export default function Page() { return <Suspense><AdminSearch /></Suspense>; }
