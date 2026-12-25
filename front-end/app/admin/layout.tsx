import type { Metadata } from "next";
import type { ReactNode } from "react";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
export const metadata: Metadata = { robots: { index: false, follow: false } };
/** Keeps every admin page from loading for anyone else. The API checks each request as well. */
export default function AdminLayout({ children }: { children: ReactNode }) { return <WorkspaceShell role="admin">{children}</WorkspaceShell>; }
