"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Checkbox } from "@/src/components/ui/checkbox";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Briefcase,
  Search,
} from "lucide-react";

interface SignUpFormProps {
  loading: boolean;
  handleSignUp: (e: React.FormEvent<HTMLFormElement>) => void;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const SignUpForm = ({
  loading,
  handleSignUp,
  error,
  fieldErrors = {},
}: SignUpFormProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [userType, setUserType] = useState("seeker");

  return (
    <form onSubmit={handleSignUp} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Full Name */}
      <div className="space-y-1.5">
        <Label
          htmlFor="name"
          className="text-xs font-bold uppercase tracking-wider text-neutral-700"
        >
          Full Name
        </Label>
        <div className="relative">
          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            id="name"
            aria-invalid={!!fieldErrors.name}
            name="name"
            placeholder="John Doe"
            required
            className="h-11 pl-10 pr-3.5 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 shadow-2xs transition-all focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 focus:outline-none"
          />
        </div>
        {fieldErrors.name && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.name}
          </p>
        )}
      </div>

      {/* Email Address */}
      <div className="space-y-1.5">
        <Label
          htmlFor="signup-email"
          className="text-xs font-bold uppercase tracking-wider text-neutral-700"
        >
          Email Address
        </Label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            id="signup-email"
            aria-invalid={!!fieldErrors.email}
            name="signup-email"
            type="email"
            placeholder="you@example.com"
            required
            className="h-11 pl-10 pr-3.5 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 shadow-2xs transition-all focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 focus:outline-none"
          />
        </div>
        {fieldErrors.email && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Phone Number */}
      <div className="space-y-1.5">
        <Label
          htmlFor="phone"
          className="text-xs font-bold uppercase tracking-wider text-neutral-700"
        >
          Phone Number
        </Label>
        <div className="relative">
          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            id="phone"
            aria-invalid={!!fieldErrors.phoneNumber}
            name="phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            required
            className="h-11 pl-10 pr-3.5 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 shadow-2xs transition-all focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 focus:outline-none"
          />
        </div>
        {fieldErrors.phoneNumber && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.phoneNumber}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <Label
          htmlFor="signup-password"
          className="text-xs font-bold uppercase tracking-wider text-neutral-700"
        >
          Password
        </Label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            id="signup-password"
            aria-invalid={!!fieldErrors.password}
            name="signup-password"
            minLength={8}
            maxLength={128}
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            required
            className="h-11 pl-10 pr-10 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 shadow-2xs transition-all focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 focus:outline-none"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {fieldErrors.password && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* Role Selector (I am a Job Seeker vs Recruiter) */}
      <div className="space-y-1.5 pt-1">
        <Label className="text-xs font-bold uppercase tracking-wider text-neutral-700">
          I am registering as a
        </Label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setUserType("seeker")}
            aria-pressed={userType === "seeker"}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-none border transition-all cursor-pointer ${
              userType === "seeker"
                ? "border-black bg-black text-white shadow-xs"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
            }`}
          >
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-none transition-colors ${
                userType === "seeker"
                  ? "bg-white text-black"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              <Search size={13} />
            </div>
            <span className="font-bold text-xs uppercase tracking-widest">Job Seeker</span>
          </button>

          <button
            type="button"
            onClick={() => setUserType("recruiter")}
            aria-pressed={userType === "recruiter"}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-none border transition-all cursor-pointer ${
              userType === "recruiter"
                ? "border-black bg-black text-white shadow-xs"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
            }`}
          >
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-none transition-colors ${
                userType === "recruiter"
                  ? "bg-white text-black"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              <Briefcase size={13} />
            </div>
            <span className="font-bold text-xs uppercase tracking-widest">Recruiter</span>
          </button>
        </div>
        <input type="hidden" name="user-type" value={userType} />
      </div>

      {/* Terms Checkbox */}
      <div className="flex items-start space-x-2.5 rounded-xl border border-neutral-100 bg-neutral-50 p-3">
        <Checkbox
          id="terms"
          name="terms"
          required
          className="mt-0.5 border-neutral-300 data-[state=checked]:bg-[#0369a1] data-[state=checked]:border-[#0369a1] rounded"
        />
        <Label
          htmlFor="terms"
          className="text-xs leading-relaxed text-neutral-600 cursor-pointer font-normal"
        >
          I agree to the{" "}
          <Link
            href="/terms-of-service"
            className="font-semibold text-neutral-900 hover:text-[#0369a1] hover:underline"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy-policy"
            className="font-semibold text-neutral-900 hover:text-[#0369a1] hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </Label>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-none bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border border-black mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Creating Account...
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            Create Account
            <ArrowRight size={14} />
          </span>
        )}
      </button>
    </form>
  );
};

export default SignUpForm;
