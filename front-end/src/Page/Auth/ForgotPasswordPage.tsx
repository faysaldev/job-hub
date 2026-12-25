"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch } from "@/src/redux/hooks";
import { logout } from "@/src/redux/features/auth/authSlice";
import { baseApi } from "@/src/redux/baseApi/baseApi";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import { RefreshCw } from "lucide-react";
import AuthShell from "@/src/components/auth/AuthShell";
import CodeField from "@/src/components/auth/CodeField";
import { PasswordRules } from "@/src/Page/Auth/SignUpPage";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { PasswordInput } from "@/src/components/ui/password-input";
import { useForgotPasswordMutation, useResetPasswordMutation } from "@/src/redux/features/auth/authApi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { Input } from "@/src/components/ui/input";

export default function ForgotPasswordPage() {
  const params = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const initialEmail = params.get("email") || "";
  const initialCode = params.get("code") || "";

  useEffect(() => {
    if (initialCode) {
      window.history.replaceState(null, "", `/reset-password?email=${encodeURIComponent(initialEmail)}`);
    }
  }, [initialCode, initialEmail]);

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [step, setStep] = useState<"request" | "reset">(initialEmail && initialCode ? "reset" : "request");
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [forgotPassword, { isLoading: requesting }] = useForgotPasswordMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const requestReset = async () => {
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    try {
      setError("");
      await forgotPassword({ email: email.trim() }).unwrap();
      setMessage("If this account can be recovered, a reset link will arrive shortly. Check your inbox and spam folder.");
      setStep("reset");
      setCooldown(60);
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "Unable to request password recovery right now."));
    }
  };

  const submitReset = async () => {
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    if (password.length < 8 || password.length > 128 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError("Use 8 to 128 characters, with at least one letter and one number.");
      return;
    }
    if (password !== confirm) {
      setError("The new passwords do not match.");
      return;
    }
    try {
      setError("");
      await resetPassword({ email: email.trim(), code, newPassword: password }).unwrap();
      invalidatePendingRefresh();
      dispatch(logout());
      dispatch(baseApi.util.resetApiState());
      toast.success("Password reset. Sign in using your new password.");
      router.replace("/sign-in");
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "Unable to reset password. The code may be expired or already used."));
    }
  };

  const first = step === "request";
  return (
    <AuthShell title={first ? "Reset your password" : "Choose a new password"} back={{ href: "/sign-in", label: "Back to sign in" }}
      intro={first ? "Enter your email and we will send you a link and a code." : "Enter the six digits from the email. The code works for 10 minutes."}>
      <form method="post" onSubmit={(event) => { event.preventDefault(); void (first ? requestReset() : submitReset()); }} className="space-y-5">
        {message && !error && <Notice tone="success">{message}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Field id="reset-email" label="Email"><Input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
        {!first && <>
          <CodeField id="reset-code" label="Code" value={code} onChange={setCode} />
          <div className="space-y-2.5"><Field id="new-password" label="New password"><PasswordInput id="new-password" autoComplete="new-password" minLength={8} maxLength={128} aria-describedby="password-rules" value={password} onChange={(event) => setPassword(event.target.value)} required /></Field><PasswordRules password={password} /></div>
          <Field id="confirm-password" label="New password again"><PasswordInput id="confirm-password" autoComplete="new-password" minLength={8} maxLength={128} value={confirm} onChange={(event) => setConfirm(event.target.value)} required /></Field>
        </>}
        <Button type="submit" size="lg" className="w-full" loading={first ? requesting : resetting}>{first ? "Send recovery link" : "Save new password"}</Button>
        {!first && <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => void requestReset()} disabled={requesting || cooldown > 0}><RefreshCw />{cooldown > 0 ? `Send again in ${cooldown}s` : "Send again"}</Button>}
      </form>
    </AuthShell>
  );
}
