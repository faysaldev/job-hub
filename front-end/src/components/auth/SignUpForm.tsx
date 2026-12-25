"use client";

import { useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/src/components/ui/checkbox";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Briefcase,
  Search,
} from "lucide-react";
import { PASSWORD_RULES } from "@/src/lib/profileRules";

interface SignUpFormProps {
  loading: boolean;
  handleSignUp: (e: React.FormEvent<HTMLFormElement>) => void;
  error?: string;
  fieldErrors?: Record<string, string>;
  onSwitchToSignIn?: () => void;
}

const SignUpForm = ({
  loading,
  handleSignUp,
  error,
  fieldErrors = {},
  onSwitchToSignIn,
}: SignUpFormProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState("seeker");

  return (
    <form onSubmit={handleSignUp} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-none border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Full Name */}
      <div className="space-y-1.5">
        <label
          htmlFor="name"
          className="block text-xs font-semibold text-neutral-700 tracking-wide"
        >
          Full Name
        </label>
        <input
          id="name"
          aria-invalid={!!fieldErrors.name}
          name="name"
          placeholder="e.g. Sarah Jenkins"
          required
          className="h-11 px-3.5 w-full rounded-none border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:ring-0 focus:outline-none transition-colors"
        />
        {fieldErrors.name && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.name}
          </p>
        )}
      </div>

      {/* Email Address */}
      <div className="space-y-1.5">
        <label
          htmlFor="signup-email"
          className="block text-xs font-semibold text-neutral-700 tracking-wide"
        >
          Email Address
        </label>
        <input
          id="signup-email"
          aria-invalid={!!fieldErrors.email}
          name="signup-email"
          type="email"
          placeholder="name@example.com"
          required
          className="h-11 px-3.5 w-full rounded-none border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:ring-0 focus:outline-none transition-colors"
        />
        {fieldErrors.email && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Phone Number */}
      <div className="space-y-1.5">
        <label
          htmlFor="phone"
          className="block text-xs font-semibold text-neutral-700 tracking-wide"
        >
          Phone Number
        </label>
        <input
          id="phone"
          aria-invalid={!!fieldErrors.phoneNumber}
          name="phone"
          type="tel"
          placeholder="+1 (555) 000-0000"
          required
          className="h-11 px-3.5 w-full rounded-none border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:ring-0 focus:outline-none transition-colors"
        />
        {fieldErrors.phoneNumber && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.phoneNumber}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <label
          htmlFor="signup-password"
          className="block text-xs font-semibold text-neutral-700 tracking-wide"
        >
          Password
        </label>
        <div className="relative">
          <input
            id="signup-password"
            aria-invalid={!!fieldErrors.password}
            name="signup-password"
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            pattern="(?=.*[a-zA-Z])(?=.*\d).*"
            title="Use at least 8 characters, with a letter and a number"
            aria-describedby="password-rules"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            required
            className="h-11 pl-3.5 pr-10 w-full rounded-none border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:ring-0 focus:outline-none transition-colors"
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
        <ul id="password-rules" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {PASSWORD_RULES.map((rule) => (
            <li key={rule.label} className={rule.met(password) ? "font-medium text-emerald-700" : "text-neutral-600"}>
              <span aria-hidden="true">{rule.met(password) ? "✓" : "•"}</span> {rule.label}
              {rule.met(password) && <span className="sr-only"> (done)</span>}
            </li>
          ))}
        </ul>
        {fieldErrors.password && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* Role Selector */}
      <div className="space-y-1.5 pt-1">
        <label className="block text-xs font-semibold text-neutral-700 tracking-wide">
          I am registering as a
        </label>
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
      <div className="flex items-start space-x-2.5 pt-1">
        <Checkbox
          id="terms"
          name="terms"
          required
          className="mt-0.5 border-neutral-300 data-[state=checked]:bg-black data-[state=checked]:border-black rounded-none"
        />
        <label
          htmlFor="terms"
          className="text-xs leading-relaxed text-neutral-600 cursor-pointer font-normal"
        >
          I agree to the{" "}
          <Link
            href="/terms-of-service"
            className="font-semibold text-neutral-900 hover:underline"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy-policy"
            className="font-semibold text-neutral-900 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </label>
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

      {/* Switch to Sign In */}
      {onSwitchToSignIn && (
        <p className="pt-2 text-center text-xs text-neutral-600">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignIn}
            className="font-bold text-neutral-900 hover:underline cursor-pointer"
          >
            Sign in
          </button>
        </p>
      )}
    </form>
  );
};

export default SignUpForm;
