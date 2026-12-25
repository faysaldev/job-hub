"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell, { authLink } from "@/src/components/auth/AuthShell";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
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
      const result = await signIn({ email: email.trim(), password: String(form.get("password") || ""), remember: form.has("remember") }).unwrap();
      if (!result?.data?.accessToken || !result?.data?.user) throw new Error("Unexpected sign-in response");
      invalidatePendingRefresh();
      dispatch(setUser({ user: result.data.user, token: result.data.accessToken }));
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "We could not sign you in. Check your connection and try again."));
    }
  };

  return (
    <AuthShell title="Welcome back" intro="Sign in to see your jobs, messages and interviews.">
      {/* "post" keeps the password out of the address if this is sent before the page has finished loading. */}
      <form method="post" onSubmit={submit} className="flex flex-col gap-5">
        {notice && !error && <Notice tone="warning">{notice}</Notice>}
        {error && <Notice tone="error">{error}{error.toLowerCase().includes("verify") && <> <Link href={`/verify-email?email=${encodeURIComponent(email.trim())}`} className="font-bold underline">Send a new code</Link></>}</Notice>}
        <Field id="email" label="Email"><Input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field id="password" label="Password"><PasswordInput id="password" name="password" autoComplete="current-password" required /></Field>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <label htmlFor="remember" className="flex min-h-8 cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><Checkbox id="remember" name="remember" defaultChecked />Keep me signed in</label>
          <Link href="/reset-password" className="text-sm font-bold text-brand-700 hover:underline">Forgot your password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>Sign in</Button>
      </form>
      <p className="border-t border-line pt-5 text-field text-ink-soft">New here? <Link href={signUpPath(undefined, next)} className={authLink}>Create an account</Link></p>
    </AuthShell>
  );
}
