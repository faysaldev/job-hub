"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useLoginMutation, useRegisterMutation } from "@/src/redux/features/auth/authApi";
import { setUser } from "@/src/redux/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/src/redux/hooks";
import { useAuth } from "@/src/hooks/useAuth";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import { apiErrorMessage, apiFieldErrors, type FormErrors } from "@/src/lib/apiErrors";
import SignInForm from "@/src/components/auth/SignInForm";
import SignUpForm from "@/src/components/auth/SignUpForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { PageLoading } from "@/src/components/feedback/LoadingStates";

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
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
      {/* Left Product Showcase on Desktop - Light, Clean, Refined Architectural Aesthetic */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[520px] shrink-0 flex-col justify-between bg-gradient-to-br from-[#f0f9ff] via-[#f8fafc] to-[#e0f2fe]/40 p-8 sm:p-12 xl:p-14 border-r border-neutral-200/80">
        {/* Brand Logo */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-neutral-900 hover:opacity-90 transition-opacity"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0284c7] border border-sky-100 shadow-2xs">
              <BriefcaseBusiness size={20} />
            </span>
            <span>JobHub</span>
          </Link>
        </div>

        {/* Hero Section & Real Product UI Preview */}
        <div className="my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#0369a1] shadow-2xs mb-4 backdrop-blur-sm">
            <Sparkles size={13} className="text-[#0369a1]" />
            <span>10,000+ Vetted Professionals</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 xl:text-4xl xl:leading-[1.15]">
            Where top talent <br />meets great teams.
          </h1>

          <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-neutral-600 max-w-sm">
            Discover verified roles, evaluate portfolio talent, and manage milestone-backed contracts in one focused workspace.
          </p>

          {/* Tangible Floating Product Mockup Card */}
          <div className="mt-7 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-lg shadow-sky-950/5">
            {/* Candidate Header */}
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80"
                    alt="Sarah Chen"
                    className="h-11 w-11 rounded-xl object-cover border border-neutral-100 shadow-2xs"
                  />
                  <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#0284c7]">
                    <CheckCircle2 size={13} className="fill-[#0284c7] text-white" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-neutral-900">Sarah Chen</h3>
                    <span className="rounded-full bg-sky-50 border border-sky-100 px-2 py-0.5 text-[10px] font-bold text-[#0369a1]">
                      Top Rated
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 font-medium">Video Editor & Colorist · San Francisco</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                Available
              </span>
            </div>

            {/* Candidate Stats Grid */}
            <div className="mt-3.5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-neutral-50 p-2.5 border border-neutral-100">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">Rate</p>
                <p className="mt-0.5 text-sm font-extrabold text-neutral-900">$85/hr</p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-2.5 border border-neutral-100">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">Rating</p>
                <p className="mt-0.5 text-sm font-extrabold text-amber-600">★ 4.9</p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-2.5 border border-neutral-100">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">Contracts</p>
                <p className="mt-0.5 text-sm font-extrabold text-[#0369a1]">38 Done</p>
              </div>
            </div>

            {/* Real-time Status Notification Pill */}
            <div className="mt-3.5 flex items-center justify-between rounded-xl bg-sky-50/70 border border-sky-100 px-3.5 py-2.5 text-xs">
              <span className="text-sky-900 font-medium text-xs">⚡ Interview Scheduled · Tomorrow at 10:00 AM</span>
              <span className="text-[11px] font-bold text-sky-700 bg-white/80 px-2 py-0.5 rounded-md border border-sky-100 shadow-2xs">
                Confirmed
              </span>
            </div>
          </div>
        </div>

        {/* Social Proof Quote */}
        <div className="border-t border-neutral-200/70 pt-6">
          <p className="text-xs leading-relaxed text-neutral-600 italic">
            &ldquo;JobHub eliminated 80% of our hiring friction. We matched with a vetted brand designer in under 48 hours.&rdquo;
          </p>
          <div className="mt-3 flex items-center gap-2.5">
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80"
              alt="David Kim"
              className="h-7 w-7 rounded-full object-cover border border-neutral-200"
            />
            <div>
              <p className="text-xs font-bold text-neutral-900">David Kim</p>
              <p className="text-[11px] text-neutral-500">Founder &amp; CEO, StudioForge</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Area - Generous, Centered, and Clean */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 min-h-screen bg-white">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-lg font-black text-neutral-900 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
              <BriefcaseBusiness size={16} />
            </span>
            JobHub
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft size={14} /> Back to home
          </Link>
        </div>

        {/* Form Container Card */}
        <div className="my-auto py-8 flex justify-center">
          <div className="w-full max-w-[440px]">
            {/* Header Titles */}
            <div className="mb-6 text-left">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-md mb-2">
                Your Account
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">
                Welcome to JobHub
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-500">
                Sign in to continue, or create an account to get started.
              </p>
            </div>

            {/* Card */}
            <div className="rounded-2xl border border-neutral-200/90 bg-white p-6 sm:p-8 shadow-xs">
              {notice && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
                >
                  {notice}
                </div>
              )}

              <Tabs defaultValue="signin" className="w-full">
                {/* Segmented Tabs */}
                <TabsList className="mb-5 grid h-11 w-full grid-cols-2 rounded-none border border-neutral-200 bg-neutral-100 p-1">
                  <TabsTrigger
                    value="signin"
                    className="rounded-none text-xs font-bold uppercase tracking-widest text-neutral-600 transition-all data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:shadow-none cursor-pointer"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger
                    value="signup"
                    className="rounded-none text-xs font-bold uppercase tracking-widest text-neutral-600 transition-all data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:shadow-none cursor-pointer"
                  >
                    Create Account
                  </TabsTrigger>
                </TabsList>

                {/* Sign In Tab */}
                <TabsContent value="signin" className="mt-0 focus-visible:outline-none">
                  <SignInForm
                    loading={loading}
                    handleSignIn={handleSignIn}
                    error={signInError}
                  />

                  {signInError.toLowerCase().includes("verify") && (
                    <Link
                      href={`/verify-email?email=${encodeURIComponent(verificationEmail)}`}
                      className="mt-3 inline-block text-xs font-semibold text-[#0369a1] hover:underline"
                    >
                      Resend verification email
                    </Link>
                  )}

                  <div className="mt-4 text-right">
                    <Link
                      href="/reset-password"
                      className="text-xs font-semibold text-[#0369a1] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </TabsContent>

                {/* Create Account Tab */}
                <TabsContent value="signup" className="mt-0 focus-visible:outline-none">
                  <SignUpForm
                    loading={loading}
                    handleSignUp={handleSignUp}
                    error={signUpError}
                    fieldErrors={signUpFields}
                  />

                  {signUpError.toLowerCase().includes("verification") && (
                    <Link
                      href={`/verify-email?email=${encodeURIComponent(verificationEmail)}`}
                      className="mt-3 inline-block text-xs font-semibold text-[#0369a1] hover:underline"
                    >
                      Continue email verification
                    </Link>
                  )}
                </TabsContent>
              </Tabs>
            </div>

            {/* Legal Notice */}
            <p className="mt-5 text-center text-xs leading-relaxed text-neutral-500">
              By signing up or signing in, you agree to our{" "}
              <Link
                href="/terms-of-service"
                className="font-semibold text-neutral-800 hover:text-[#0369a1] hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-semibold text-neutral-800 hover:text-[#0369a1] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Bottom subtle copyright */}
        <p className="text-center text-[11px] text-neutral-400">
          © {new Date().getFullYear()} JobHub. All rights reserved.
        </p>
      </div>
    </main>
  );
}
