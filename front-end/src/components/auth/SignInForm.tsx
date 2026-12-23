"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight } from "lucide-react";

interface SignInFormProps {
  loading: boolean;
  handleSignIn: (e: React.FormEvent<HTMLFormElement>) => void;
  error?: string;
  onSwitchToSignUp?: () => void;
}

const SignInForm = ({
  loading,
  handleSignIn,
  error,
  onSwitchToSignUp,
}: SignInFormProps) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form onSubmit={handleSignIn} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-none border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Email Address */}
      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-xs font-semibold text-neutral-700 tracking-wide"
        >
          Email Address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="name@example.com"
          required
          className="h-11 px-3.5 w-full rounded-none border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:ring-0 focus:outline-none transition-colors"
        />
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="block text-xs font-semibold text-neutral-700 tracking-wide"
          >
            Password
          </label>
          <Link
            href="/reset-password"
            className="text-xs font-semibold text-[#0369a1] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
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
            Signing In...
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            Sign In
            <ArrowRight size={14} />
          </span>
        )}
      </button>

      {/* Switch to Create Account */}
      {onSwitchToSignUp && (
        <p className="pt-2 text-center text-xs text-neutral-600">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="font-bold text-neutral-900 hover:underline cursor-pointer"
          >
            Create account
          </button>
        </p>
      )}
    </form>
  );
};

export default SignInForm;
