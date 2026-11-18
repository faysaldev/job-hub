"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Mail, RefreshCw, ShieldCheck } from "lucide-react";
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
        router.replace(result.data.user.role === "recruiter" ? "/recruiter" : "/job-seeker");
      } catch (failure: unknown) {
        setError(apiErrorMessage(failure, "Could not verify this link. Request another code if it expired."));
      }
    },
    [verifyEmail, dispatch, router]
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
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="w-full max-w-[480px]">
        {/* Top Header */}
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
            <Mail size={22} />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
            Verify your email
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
            We&apos;ve sent a six-digit verification code to your email. Enter it below to activate your account.
          </p>

          {feedback && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-900"
            >
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{feedback}</span>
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
              void verify(email, code);
            }}
            className="mt-6 space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="verify-email"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
              >
                Email address
              </label>
              <Input
                id="verify-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="h-11 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="verify-code"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
              >
                Verification code
              </label>
              <Input
                id="verify-code"
                type="text"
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

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full h-11 rounded-none bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border border-black mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            >
              <ShieldCheck size={16} />
              {isVerifying ? "Verifying…" : "Verify Email"}
            </button>
          </form>

          <div className="mt-6 border-t border-neutral-100 pt-5">
            <p className="text-xs text-neutral-500">
              Didn&apos;t get the email? Check your spam folder or request a new code.
            </p>
            <button
              type="button"
              onClick={() => void resend()}
              disabled={isResending || cooldown > 0}
              className="mt-3 w-full h-11 rounded-none border border-black bg-white text-xs font-bold uppercase tracking-widest text-black hover:bg-neutral-50 active:bg-neutral-100 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            >
              <RefreshCw size={14} />
              {cooldown > 0 ? `Resend available in ${cooldown}s` : isResending ? "Requesting…" : "Resend Verification Code"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
