"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BriefcaseBusiness, Check, Search } from "lucide-react";
import AuthShell from "@/src/components/auth/AuthShell";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { PasswordInput } from "@/src/components/ui/password-input";
import { useAddress } from "@/src/hooks/useAddress";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors, type FormErrors } from "@/src/lib/apiErrors";
import { PASSWORD_RULES } from "@/src/lib/profileRules";
import { homeFor } from "@/src/lib/roles";
import { afterSignIn, safeNext, signInPath, type SignUpRole } from "@/src/lib/signIn";
import { useRegisterMutation } from "@/src/redux/features/auth/authApi";

const ROLES = [
  { value: "seeker", title: "Find work", text: "Apply and follow your applications", icon: Search },
  { value: "recruiter", title: "Hire people", text: "Post jobs and review applicants", icon: BriefcaseBusiness },
] as const;

export default function SignUpPage() {
  const router = useRouter(), address = useAddress(), next = address.get("next");
  const { isAuthenticated, user } = useAuth();
  const [signUp, { isLoading }] = useRegisterMutation();
  const [picked, setPicked] = useState<SignUpRole | null>(null);
  const role: SignUpRole = picked ?? (address.get("role") === "recruiter" ? "recruiter" : "seeker");
  const [password, setPassword] = useState(""), [error, setError] = useState(""), [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => { if (isAuthenticated && user) router.replace(afterSignIn(homeFor(user.role), next)); }, [isAuthenticated, user, next, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget), text = (name: string) => String(form.get(name) || "").trim();
    const email = text("signup-email").toLowerCase(), back = safeNext(next);
    const verify = (recent: boolean) => router.push(`/verify-email?${new URLSearchParams({ email, ...(recent ? { recent: "1" } : {}), ...(back ? { next: back } : {}) })}`);
    setError(""); setErrors({});
    try {
      const result = await signUp({ name: text("name"), email, phoneNumber: text("phone"), password, role }).unwrap();
      if (result?.code !== 201) throw new Error("We could not create the account. Please try again.");
      verify(true);
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "We could not create the account. Please try again."));
      setErrors(apiFieldErrors(failure));
      // The account exists, but its email could not be sent. A new code can be asked for there.
      if ((failure as { status?: number })?.status === 503) verify(false);
    }
  };

  return (
    <AuthShell title="Create your account" intro="Free to start. Choose what you are here for." side={role === "recruiter" ? "employer" : "seeker"}
      footer={<>Already have an account? <Link href={signInPath(next)} className="font-semibold text-brand hover:underline">Sign in</Link></>}>
      <form method="post" onSubmit={submit} className="space-y-5">
        {error && <Notice tone="error">{error}</Notice>}
        <fieldset><legend className="sr-only">I want to</legend><div className="grid grid-cols-2 gap-3">
          {ROLES.map(({ value, title, text, icon: Icon }) => (
            <label key={value} className="relative flex cursor-pointer flex-col gap-1 rounded-2xl border border-line-strong bg-white p-4 shadow-sm transition-colors hover:border-gray-400 has-checked:border-brand has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
              <input type="radio" name="user-type" value={value} checked={role === value} onChange={() => setPicked(value)} className="peer sr-only" />
              <Icon aria-hidden="true" className="mb-2 size-5 text-brand" /><span className="font-semibold text-ink">{title}</span><span className="text-xs leading-5 text-ink-soft">{text}</span>
              <span aria-hidden="true" className="absolute right-3 top-3 hidden size-5 place-items-center rounded-full bg-brand text-white peer-checked:grid"><Check className="size-3" /></span>
            </label>))}</div></fieldset>
        <Field id="name" label="Full name" error={errors.name}><Input id="name" name="name" autoComplete="name" required {...errorProps("name", errors.name)} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="signup-email" label="Email" error={errors.email}><Input id="signup-email" name="signup-email" type="email" autoComplete="email" required {...errorProps("signup-email", errors.email)} /></Field>
          <Field id="phone" label="Phone number" error={errors.phoneNumber}><Input id="phone" name="phone" type="tel" autoComplete="tel" required {...errorProps("phone", errors.phoneNumber)} /></Field>
        </div>
        <div className="space-y-2.5"><Field id="signup-password" label="Password" error={errors.password}>
          <PasswordInput id="signup-password" name="signup-password" autoComplete="new-password" required minLength={8} maxLength={128} pattern="(?=.*[a-zA-Z])(?=.*\d).*" title="Use at least 8 characters, with a letter and a number"
            value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={!!errors.password} aria-describedby="password-rules" /></Field>
          <PasswordRules password={password} /></div>
        <label htmlFor="terms" className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-ink-soft"><Checkbox id="terms" name="terms" required className="mt-0.5" />
          <span>I agree to the <Link href="/terms-of-service" className="font-medium text-ink underline">Terms of Service</Link> and <Link href="/privacy-policy" className="font-medium text-ink underline">Privacy Policy</Link>.</span></label>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>Create account</Button>
      </form>
    </AuthShell>
  );
}

/** What a password needs, ticked off while it is typed. */
export function PasswordRules({ password }: { password: string }) {
  return <ul id="password-rules" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">{PASSWORD_RULES.map(({ label, met }) => (
    <li key={label} className={met(password) ? "font-medium text-emerald-700" : "text-ink-soft"}><span aria-hidden="true">{met(password) ? "✓" : "•"}</span> {label}{met(password) && <span className="sr-only"> (done)</span>}</li>))}</ul>;
}
