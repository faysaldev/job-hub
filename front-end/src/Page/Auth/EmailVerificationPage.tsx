"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import AuthShell from "@/src/components/auth/AuthShell";
import CodeField from "@/src/components/auth/CodeField";
import SendAgain from "@/src/components/auth/SendAgain";
import { useCountdown } from "@/src/hooks/useCountdown";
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
  const [cooldown, setCooldown] = useCountdown(params.get("recent") === "1" ? 60 : 0);
  const processedLink = useRef<string | null>(null);

  useEffect(() => {
    if (linkCode) {
      window.history.replaceState(null, "", `/verify-email?email=${encodeURIComponent(linkEmail)}`);
    }
  }, [linkCode, linkEmail]);

  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation();
  const [resendVerification, { isLoading: isResending }] = useResendVerificationMutation();

  const verify = useCallback(
    async (targetEmail: string, targetCode: string) => {
      if (!targetEmail.trim() || !/^\d{6}$/.test(targetCode)) {
        setError("Write your email and the six digits from it.");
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
        setFeedback("Email confirmed. Opening your account…");
        router.replace(afterSignIn(homeFor(result.data.user.role), next));
      } catch (failure: unknown) {
        setCode("");
        setError(apiErrorMessage(failure, "This code did not work. Send a new one if it is older than 10 minutes."));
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
      setFeedback("If this account is waiting to be confirmed, a new code is on its way.");
      setCooldown(60);
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "We could not send a new code. Try again in a moment."));
    }
  };

  return (
    <AuthShell icon={MailCheck} title="Check your email" side="confirm"
      intro={<>We sent a 6 digit code{linkEmail ? <> to <strong className="font-bold break-words text-ink">{linkEmail}</strong></> : " to your email"}. It works for 10 minutes.</>}>
      <form method="post" onSubmit={(event) => { event.preventDefault(); void verify(email, code); }} className="flex flex-col gap-5">
        {feedback && !error && <Notice tone="success">{feedback}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        {!linkEmail && <Field id="verify-email" label="Email"><Input id="verify-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>}
        <CodeField id="verify-code" label="Code" value={code} onChange={setCode} />
        <Button type="submit" size="lg" className="w-full" loading={isVerifying}>Confirm email</Button>
        <SendAgain left={cooldown} sending={isResending} onSend={() => void resend()} />
      </form>
    </AuthShell>
  );
}
