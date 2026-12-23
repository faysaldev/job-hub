"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Briefcase,
  BriefcaseBusiness,
  CalendarCheck,
  FileCheck2,
  UserCheck,
} from "lucide-react";
import { useLoginMutation, useRegisterMutation } from "@/src/redux/features/auth/authApi";
import { setUser } from "@/src/redux/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/src/redux/hooks";
import { useAuth } from "@/src/hooks/useAuth";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import { apiErrorMessage, apiFieldErrors, type FormErrors } from "@/src/lib/apiErrors";
import SignInForm from "@/src/components/auth/SignInForm";
import SignUpForm from "@/src/components/auth/SignUpForm";
import { PageLoading } from "@/src/components/feedback/LoadingStates";

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [signInError, setSignInError] = useState("");
  const [signUpError, setSignUpError] = useState("");
  const [signUpFields, setSignUpFields] = useState<FormErrors>({});
  const [verificationEmail, setVerificationEmail] = useState("");
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user, sessionChecked } = useAuth();
  const notice = useAppSelector((state) => state.auth.sessionNotice);
  const [signIn] = useLoginMutation();
  const [signUp] = useRegisterMutation();

  useEffect(() => {
    if (sessionChecked && isAuthenticated && user) {
      router.replace(
        user.role === "recruiter"
          ? "/recruiter"
          : user.role === "seeker"
          ? "/job-seeker"
          : "/"
      );
    }
  }, [sessionChecked, isAuthenticated, user, router]);

  const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    setSignInError("");
    setVerificationEmail(email);
    setLoading(true);
    try {
      const result = await signIn({
        email,
        password: String(form.get("password") || ""),
      }).unwrap();
      if (!result?.data?.accessToken || !result?.data?.user)
        throw new Error("Unexpected sign-in response");
      invalidatePendingRefresh();
      dispatch(setUser({ user: result.data.user, token: result.data.accessToken }));
      toast.success("Signed in successfully");
    } catch (error: unknown) {
      setSignInError(
        apiErrorMessage(
          error,
          "Unable to sign in. Check your credentials and connection."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("signup-email") || "").trim().toLowerCase();
    setSignUpError("");
    setSignUpFields({});
    setVerificationEmail(email);
    setLoading(true);
    try {
      const result = await signUp({
        name: String(form.get("name") || "").trim(),
        email,
        phoneNumber: String(form.get("phone") || "").trim(),
        password: String(form.get("signup-password") || ""),
        role: form.get("user-type") === "recruiter" ? "recruiter" : "seeker",
      }).unwrap();
      if (result?.code !== 201)
        throw new Error("Unable to complete registration. Please try again.");
      router.push(`/verify-email?email=${encodeURIComponent(email)}&recent=1`);
    } catch (error: unknown) {
      const message = apiErrorMessage(error, "Unable to create account.");
      setSignUpError(message);
      setSignUpFields(apiFieldErrors(error));
      if ((error as { status?: number })?.status === 503) {
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!sessionChecked || (isAuthenticated && user))
    return <PageLoading heading="Checking your session" cards={1} />;

  return (
    <main
      id="main-content"
      className="min-h-screen flex flex-col lg:flex-row bg-white"
    >
      {/* Left 50% Panel - Solid Deep Black Background (JobHub Talent Network) */}
      <div className="w-full lg:w-1/2 min-h-[460px] lg:min-h-screen bg-black flex flex-col justify-between p-8 sm:p-12 lg:p-16 xl:p-20 text-white selection:bg-white selection:text-black">
        {/* Brand Logo */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0284c7] text-white shadow-sm">
              <BriefcaseBusiness size={20} />
            </span>
            <span className="text-white text-lg font-bold tracking-tight">JobHub</span>
          </Link>
        </div>

        {/* Center Display: Eyebrow + Headline + 2x2 JobHub Pillars Grid */}
        <div className="my-auto py-10 lg:py-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400 mb-3 font-mono">
            VERIFIED TALENT PLATFORM
          </p>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white leading-[1.18]">
            Where top talent meets <br />
            great teams, in one place.
          </h1>

          {/* 2x2 Feature Cards Grid tailored specifically to JobHub */}
          <div className="mt-8 grid grid-cols-2 gap-3 max-w-sm">
            {/* Pillar 1: Open Roles */}
            <div className="flex items-center gap-3 rounded-lg border border-neutral-800/80 bg-[#0d0d0d] px-3.5 py-3 transition-colors hover:border-neutral-700">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-amber-400 text-black">
                <Briefcase size={15} />
              </div>
              <span className="text-xs font-medium text-neutral-200">Open Roles</span>
            </div>

            {/* Pillar 2: Vetted Talent */}
            <div className="flex items-center gap-3 rounded-lg border border-neutral-800/80 bg-[#0d0d0d] px-3.5 py-3 transition-colors hover:border-neutral-700">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-emerald-500 text-white">
                <UserCheck size={15} />
              </div>
              <span className="text-xs font-medium text-neutral-200">Vetted Talent</span>
            </div>

            {/* Pillar 3: Direct Apply */}
            <div className="flex items-center gap-3 rounded-lg border border-neutral-800/80 bg-[#0d0d0d] px-3.5 py-3 transition-colors hover:border-neutral-700">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-sky-500 text-white">
                <FileCheck2 size={15} />
              </div>
              <span className="text-xs font-medium text-neutral-200">Direct Apply</span>
            </div>

            {/* Pillar 4: Interviews & Offers */}
            <div className="flex items-center gap-3 rounded-lg border border-neutral-800/80 bg-[#0d0d0d] px-3.5 py-3 transition-colors hover:border-neutral-700">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-purple-500 text-white">
                <CalendarCheck size={15} />
              </div>
              <span className="text-xs font-medium text-neutral-200">Interviews</span>
            </div>
          </div>
        </div>

        {/* Bottom Left Copyright */}
        <p className="text-xs text-neutral-500">
          © {new Date().getFullYear()} JobHub. All rights reserved.
        </p>
      </div>

      {/* Right 50% Panel - Solid Pure White Background (Minimal, Clean Architectural Canvas) */}
      <div className="w-full lg:w-1/2 min-h-screen bg-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 xl:p-20">
        {/* Top Navigation */}
        <div className="flex items-center justify-between lg:justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-lg font-bold text-neutral-900 lg:hidden"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0284c7] text-white">
              <BriefcaseBusiness size={18} />
            </span>
            <span>JobHub</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 visited:text-neutral-600 hover:text-neutral-900 transition-colors no-underline"
          >
            Back to website <ArrowUpRight size={14} />
          </Link>
        </div>

        {/* Form Container - Direct on canvas with no bulky card wrapper */}
        <div className="my-auto py-8 w-full max-w-[400px] mx-auto">
          {/* Eyebrow with blue square bullet */}
          <div className="flex items-center gap-2 mb-3">
            <span className="h-2 w-2 bg-[#0284c7] inline-block" />
            <span className="text-xs font-bold uppercase tracking-widest text-neutral-900">
              JOBHUB DASHBOARD
            </span>
          </div>

          {/* Heading */}
          <h2 className="text-3xl sm:text-4xl font-normal tracking-tight text-neutral-950 leading-tight">
            {tab === "signin" ? (
              <>
                Sign in to your <br />
                workspace.
              </>
            ) : (
              <>
                Create your <br />
                workspace.
              </>
            )}
          </h2>

          {/* Subtitle */}
          <p className="mt-2 text-xs sm:text-sm text-neutral-500 leading-relaxed">
            {tab === "signin"
              ? "Use the email and password associated with your JobHub account."
              : "Register as a verified job seeker or recruiter to access your workspace."}
          </p>

          {notice && (
            <div
              role="status"
              className="mt-4 rounded-none border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
            >
              {notice}
            </div>
          )}

          {/* Tabs: Symmetrical Rectangular Segmented Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-6 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab("signin");
                setSignInError("");
              }}
              className={`h-10 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center cursor-pointer rounded-none border ${
                tab === "signin"
                  ? "bg-black text-white border-black shadow-xs"
                  : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-black"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("signup");
                setSignUpError("");
              }}
              className={`h-10 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center cursor-pointer rounded-none border ${
                tab === "signup"
                  ? "bg-black text-white border-black shadow-xs"
                  : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-black"
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form Content */}
          {tab === "signin" ? (
            <div className="focus-visible:outline-none">
              <SignInForm
                loading={loading}
                handleSignIn={handleSignIn}
                error={signInError}
                onSwitchToSignUp={() => setTab("signup")}
              />

              {signInError.toLowerCase().includes("verify") && (
                <Link
                  href={`/verify-email?email=${encodeURIComponent(verificationEmail)}`}
                  className="mt-3 inline-block text-xs font-semibold text-[#0369a1] hover:underline"
                >
                  Resend verification email
                </Link>
              )}
            </div>
          ) : (
            <div className="focus-visible:outline-none">
              <SignUpForm
                loading={loading}
                handleSignUp={handleSignUp}
                error={signUpError}
                fieldErrors={signUpFields}
                onSwitchToSignIn={() => setTab("signin")}
              />

              {signUpError.toLowerCase().includes("verification") && (
                <Link
                  href={`/verify-email?email=${encodeURIComponent(verificationEmail)}`}
                  className="mt-3 inline-block text-xs font-semibold text-[#0369a1] hover:underline"
                >
                  Continue email verification
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Bottom Help Text */}
        <div className="text-center lg:text-left text-xs text-neutral-500 pt-6">
          Having trouble? Contact{" "}
          <a
            href="mailto:support@jobhub.com"
            className="text-neutral-700 hover:text-black font-medium underline"
          >
            support@jobhub.com
          </a>
        </div>
      </div>
    </main>
  );
}
