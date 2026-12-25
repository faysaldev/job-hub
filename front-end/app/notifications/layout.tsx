"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { useAuth } from "@/src/hooks/useAuth";
import { signInPath } from "@/src/lib/signIn";

/** Shared by every kind of account: people keep their own side menu. */
export default function NotificationsLayout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, sessionChecked } = useAuth(), router = useRouter();
  useEffect(() => { if (sessionChecked && !isAuthenticated) router.replace(signInPath("/notifications")); }, [sessionChecked, isAuthenticated, router]);
  if (!isAuthenticated || !user) return <WorkspaceLoading />;
  return <WorkspaceShell role={user.role}>{children}</WorkspaceShell>;
}
