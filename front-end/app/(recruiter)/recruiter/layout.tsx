"use client";

import { homeFor } from "@/src/lib/roles";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/hooks/useAuth";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";

/** Rehydration-aware role guard; resource-level permissions remain server-enforced. */
export default function RecruiterGuardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, user, sessionChecked: ready } = useAuth();
  const permitted = isAuthenticated && user?.role === "recruiter";
  useEffect(() => {
    if (!ready || permitted) return;
    if (!isAuthenticated) router.replace("/auth");
    else router.replace(homeFor(user?.role));
  }, [ready, permitted, isAuthenticated, user?.role, router]);
  if (!ready || !permitted) return <WorkspaceLoading />;
  return <>{children}</>;
}
