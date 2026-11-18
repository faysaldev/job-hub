"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch } from "@/src/redux/hooks";
import { logout } from "@/src/redux/features/auth/authSlice";
import { baseApi } from "@/src/redux/baseApi/baseApi";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, LockKeyhole, Mail, RefreshCw } from "lucide-react";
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
      setError("Use 8–128 characters, including at least one letter and one number.");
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
      router.replace("/auth");
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "Unable to reset password. The code may be expired or already used."));
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="w-full max-w-[480px]">
        {/* Logo */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-neutral-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
              <BriefcaseBusiness size={20} />
            </span>
            JobHub
          </Link>
          <Link
            href="/auth"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-7 sm:p-10 shadow-xs">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-[#0369a1]">
            {step === "request" ? <Mail size={22} /> : <LockKeyhole size={22} />}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
            {step === "request" ? "Reset your password" : "Choose a new password"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
            {step === "request"
              ? "Enter your account email. If eligible, we will send a one-time recovery link."
              : "Use the six-digit code sent to your email. It expires after 10 minutes."}
          </p>

          {message && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-sky-100 bg-sky-50 p-3 text-xs text-sky-800"
            >
              {message}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 font-medium"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void (step === "request" ? requestReset() : submitReset());
            }}
            className="mt-6 space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
              >
                Email address
              </label>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="h-11 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
                placeholder="you@example.com"
              />
            </div>

            {step === "reset" && (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-code"
                    className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                  >
                    Reset code
                  </label>
                  <Input
                    id="reset-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                    className="h-11 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 tracking-[.25em] focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
                    placeholder="000000"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                  >
                    New password
                  </label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    className="h-11 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
                  />
                  <p className="text-[11px] text-neutral-500">
                    8–128 characters with at least one letter and one number.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                  >
                    Confirm password
                  </label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    required
                    className="h-11 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={requesting || resetting}
              className="w-full h-11 rounded-none bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border border-black mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            >
              {step === "request"
                ? requesting
                  ? "Requesting…"
                  : "Send recovery link"
                : resetting
                ? "Updating password…"
                : "Reset password"}
            </button>
          </form>

          {step === "reset" && (
            <div className="mt-6 border-t border-neutral-100 pt-5">
              <button
                type="button"
                onClick={() => void requestReset()}
                disabled={requesting || cooldown > 0}
                className="w-full h-11 rounded-none border border-black bg-white text-xs font-bold uppercase tracking-widest text-black hover:bg-neutral-50 active:bg-neutral-100 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
              >
                <RefreshCw size={14} />
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
