"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import AuthShell from "@/src/components/auth/AuthShell";
import CodeField from "@/src/components/auth/CodeField";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { afterSignIn } from "@/src/lib/signIn";
import { homeFor } from "@/src/lib/roles";
import { useVerifyEmailMutation, useResendVerificationMutation } from "@/src/redux/features/auth/authApi";
import { useAppDispatch } from "@/src/redux/hooks";
import { setUser } from "@/src/redux/features/auth/authSlice";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { Input } from "@/src/components/ui/input";

export default function EmailVerificationPage() {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const linkEmail = params.get("email") || "";
  const linkCode = params.get("code") || "";
  const next = params.get("next");
  const [email, setEmail] = useState(linkEmail);
  const [code, setCode] = useState(linkCode);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(params.get("recent") === "1" ? 60 : 0);
  const processedLink = useRef<string | null>(null);

  useEffect(() => {
    if (linkCode) {
      window.history.replaceState(null, "", `/verify-email?email=${encodeURIComponent(linkEmail)}`);
    }
  }, [linkCode, linkEmail]);

  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation();
  const [resendVerification, { isLoading: isResending }] = useResendVerificationMutation();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const verify = useCallback(
    async (targetEmail: string, targetCode: string) => {
      if (!targetEmail.trim() || !/^\d{6}$/.test(targetCode)) {
        setError("Enter your email and a valid six-digit verification code.");
        return;
      }
      try {
        setError("");
        setFeedback("");
        const result = await verifyEmail({ email: targetEmail.trim(), code: Number(targetCode) }).unwrap();
        if (!result?.data?.accessToken || !result?.data?.user)
          throw new Error("Unexpected verification response");
        invalidatePendingRefresh();
        dispatch(setUser({ user: result.data.user, token: result.data.accessToken }));
        setFeedback("Email verified successfully. Opening your dashboard…");
        router.replace(afterSignIn(homeFor(result.data.user.role), next));
      } catch (failure: unknown) {
        setError(apiErrorMessage(failure, "Could not verify this link. Request another code if it expired."));
      }
    },
    [verifyEmail, dispatch, router, next]
  );

  useEffect(() => {
    if (!linkEmail || !/^\d{6}$/.test(linkCode)) return;
    const key = `${linkEmail}:${linkCode}`;
    if (processedLink.current === key) return;
    processedLink.current = key;
    void verify(linkEmail, linkCode);
  }, [linkEmail, linkCode, verify]);

  const resend = async () => {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    if (cooldown > 0) return;
    try {
      setError("");
      await resendVerification({ email: email.trim() }).unwrap();
      setFeedback("If verification is pending, another link will be emailed shortly. Check spam too.");
      setCooldown(60);
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "Unable to request another link."));
    }
  };

  return (
    <AuthShell title="Check your email" back={{ href: "/sign-in", label: "Back to sign in" }} intro="We sent you a link and a six-digit code. Use either one to finish your account.">
      <form method="post" onSubmit={(event) => { event.preventDefault(); void verify(email, code); }} className="space-y-5">
        {feedback && !error && <Notice tone="success">{feedback}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Field id="verify-email" label="Email"><Input id="verify-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
        <CodeField id="verify-code" label="Code" value={code} onChange={setCode} />
        <Button type="submit" size="lg" className="w-full" loading={isVerifying}>Verify email</Button>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => void resend()} disabled={isResending || cooldown > 0}><RefreshCw />{cooldown > 0 ? `Send again in ${cooldown}s` : "Send again"}</Button>
        <p className="text-center text-sm text-ink-soft">Nothing in your inbox? Look in the spam folder too.</p>
      </form>
    </AuthShell>
  );
}
