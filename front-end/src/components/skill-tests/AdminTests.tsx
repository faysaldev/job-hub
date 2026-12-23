"use client";
import Link from "next/link";
import Header from "@/src/components/common/Header";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import TestManager from "./TestManager";
export default function AdminTests() {
  const { user, isAuthenticated, sessionChecked } = useAuth();
  const allowed = isAuthenticated && user?.role === "admin";
  return <div className="min-h-screen bg-[#f5f7fb]"><Header /><main className="mx-auto max-w-4xl space-y-6 px-4 py-10">{!sessionChecked ? <p className="text-sm text-slate-600">Loading…</p> : !allowed ? <p role="alert">This page is for administrators.</p> : <>
    <Link href="/admin" className="text-sm font-medium text-[#456882] hover:underline">Back to administration</Link>
    <PageHeader kicker="Administration" title="Site skill tests">Any job seeker can take a published site test. Passing it puts a badge on their profile.</PageHeader><TestManager /></>}</main></div>;
}
