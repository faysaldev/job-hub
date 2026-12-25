"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/src/hooks/useAuth";
import { homeFor } from "@/src/lib/roles";
import { signInPath } from "@/src/lib/signIn";
import type { AuthUser } from "@/src/redux/features/auth/authSlice";
import { useAppSelector } from "@/src/redux/hooks";

/** True once an account of this kind is signed in. Others go to their own workspace, visitors to the sign-in page and back. */
export function useRequireAccount(role: AuthUser["role"]) {
  const { user, isAuthenticated, sessionChecked } = useAuth();
  const expired = useAppSelector((state) => !!state.auth.sessionNotice);
  const router = useRouter(), pathname = usePathname(), wasIn = useRef(false);
  const allowed = sessionChecked && isAuthenticated && user?.role === role;
  useEffect(() => {
    if (allowed) wasIn.current = true;
    else if (sessionChecked && isAuthenticated) router.replace(homeFor(user?.role));
    // After signing out on purpose, the next person starts at their own overview.
    else if (sessionChecked) router.replace(signInPath(wasIn.current && !expired ? null : pathname));
  }, [allowed, sessionChecked, isAuthenticated, user?.role, router, pathname, expired]);
  return allowed;
}
