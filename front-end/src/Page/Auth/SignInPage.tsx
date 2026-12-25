"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/src/components/auth/AuthShell";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { PasswordInput } from "@/src/components/ui/password-input";
import { useAddress } from "@/src/hooks/useAddress";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import { homeFor } from "@/src/lib/roles";
import { afterSignIn, signUpPath } from "@/src/lib/signIn";
import { useLoginMutation } from "@/src/redux/features/auth/authApi";
import { setUser } from "@/src/redux/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/src/redux/hooks";

export default function SignInPage() {
  const router = useRouter(), dispatch = useAppDispatch(), next = useAddress().get("next");
  const { isAuthenticated, user } = useAuth();
  const notice = useAppSelector((state) => state.auth.sessionNotice);
  const [signIn, { isLoading }] = useLoginMutation();
  const [error, setError] = useState(""), [email, setEmail] = useState("");

  useEffect(() => { if (isAuthenticated && user) router.replace(afterSignIn(homeFor(user.role), next)); }, [isAuthenticated, user, next, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    try {
      const result = await signIn({ email: email.trim(), password: String(form.get("password") || "") }).unwrap();
      if (!result?.data?.accessToken || !result?.data?.user) throw new Error("Unexpected sign-in response");
      invalidatePendingRefresh();
      dispatch(setUser({ user: result.data.user, token: result.data.accessToken }));
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "We could not sign you in. Check your connection and try again."));
    }
  };

  return (
    <AuthShell title="Welcome back" intro="Sign in to see your jobs, messages and interviews."
      footer={<>New to JobHub? <Link href={signUpPath(undefined, next)} className="font-semibold text-brand hover:underline">Create an account</Link></>}>
      {/* "post" keeps the password out of the address if this is sent before the page has finished loading. */}
      <form method="post" onSubmit={submit} className="space-y-5">
        {notice && !error && <Notice tone="warning">{notice}</Notice>}
        {error && <Notice tone="error">{error}{error.toLowerCase().includes("verify") && <> <Link href={`/verify-email?email=${encodeURIComponent(email.trim())}`} className="font-semibold underline">Send a new code</Link></>}</Notice>}
        <Field id="email" label="Email"><Input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <div className="relative"><Field id="password" label="Password"><PasswordInput id="password" name="password" autoComplete="current-password" required /></Field>
          <Link href="/reset-password" className="absolute right-0 top-0 text-sm font-medium text-brand hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>Sign in</Button>
      </form>
    </AuthShell>
  );
}
