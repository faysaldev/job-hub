"use client";
import type { ReactNode } from "react";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import { useRequireAccount } from "@/src/hooks/useRequireAccount";

/** Keeps recruiter pages from loading for anyone else. What a teammate may do is decided by the API. */
export default function RecruiterGuardLayout({ children }: { children: ReactNode }) {
  return useRequireAccount("recruiter") ? <>{children}</> : <WorkspaceLoading />;
}
