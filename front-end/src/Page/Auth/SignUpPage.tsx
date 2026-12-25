"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, UserRoundSearch } from "lucide-react";
import AuthShell, { authLink } from "@/src/components/auth/AuthShell";
import NewPassword from "@/src/components/auth/NewPassword";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { useAddress } from "@/src/hooks/useAddress";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors, type FormErrors } from "@/src/lib/apiErrors";
import { homeFor } from "@/src/lib/roles";
import { afterSignIn, safeNext, signInPath, type SignUpRole } from "@/src/lib/signIn";
import { useRegisterMutation } from "@/src/redux/features/auth/authApi";

const ROLES = [
  { value: "seeker", title: "I want a job", text: "Free, for as long as you look", icon: UserRoundSearch },
  { value: "recruiter", title: "I want to hire", text: "One open job is free", icon: Building2 },
] as const;

export default function SignUpPage() {
  const router = useRouter(), address = useAddress(), next = address.get("next");
  const { isAuthenticated, user } = useAuth();
  const [signUp, { isLoading }] = useRegisterMutation();
  const [picked, setPicked] = useState<SignUpRole | null>(null);
  const role: SignUpRole = picked ?? (address.get("role") === "recruiter" ? "recruiter" : "seeker");
  const [error, setError] = useState(""), [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => { if (isAuthenticated && user) router.replace(afterSignIn(homeFor(user.role), next)); }, [isAuthenticated, user, next, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget), text = (name: string) => String(form.get(name) || "").trim();
    const email = text("signup-email").toLowerCase(), back = safeNext(next);
    const verify = (recent: boolean) => router.push(`/verify-email?${new URLSearchParams({ email, ...(recent ? { recent: "1" } : {}), ...(back ? { next: back } : {}) })}`);
    setError(""); setErrors({});
    try {
      const result = await signUp({ name: text("name"), email, password: String(form.get("signup-password") || ""), role }).unwrap();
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
    <AuthShell title="Create your account" side={role === "recruiter" ? "hiring" : "profile"}>
      <form method="post" onSubmit={submit} className="flex flex-col gap-5">
        {error && <Notice tone="error">{error}</Notice>}
        <fieldset><legend className="sr-only">What are you here for?</legend><div className="flex flex-wrap gap-3">
          {ROLES.map(({ value, title, text, icon: Icon }) => (
            <label key={value} className="flex flex-[1_1_180px] cursor-pointer flex-col gap-2 rounded-[14px] border-2 border-line bg-white p-4 text-ink-soft transition-colors hover:border-line-strong has-checked:border-brand has-checked:bg-brand-50 has-checked:text-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
              <input type="radio" name="user-type" value={value} checked={role === value} onChange={() => setPicked(value)} className="sr-only" />
              <Icon aria-hidden="true" strokeWidth={1.8} className="size-6" /><span className="text-base leading-normal font-bold text-ink">{title}</span><span className="text-note text-ink-soft">{text}</span>
            </label>))}</div></fieldset>
        <Field id="name" label="Full name" error={errors.name}><Input id="name" name="name" autoComplete="name" placeholder="Amina Rahman" required minLength={3} maxLength={100} {...errorProps("name", errors.name)} /></Field>
        <Field id="signup-email" label="Email" error={errors.email}><Input id="signup-email" name="signup-email" type="email" autoComplete="email" placeholder="you@example.com" required {...errorProps("signup-email", errors.email)} /></Field>
        <NewPassword id="signup-password" label="Password" error={errors.password} />
        <label htmlFor="terms" className="flex cursor-pointer items-start gap-2.5 text-field font-medium text-ink"><Checkbox id="terms" name="terms" required className="mt-0.75" />
          <span>I agree to the <Link href="/terms-of-service" className={authLink}>terms</Link> and the <Link href="/privacy-policy" className={authLink}>privacy policy</Link></span></label>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>Create account</Button>
      </form>
      <p className="text-field text-ink-soft">Already have one? <Link href={signInPath(next)} className={authLink}>Sign in</Link></p>
    </AuthShell>
  );
}
