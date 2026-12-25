"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch } from "@/src/redux/hooks";
import { logout, setUser } from "@/src/redux/features/auth/authSlice";
import { baseApi } from "@/src/redux/baseApi/baseApi";
import { invalidatePendingRefresh } from "@/src/lib/authSession";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import AuthShell from "@/src/components/auth/AuthShell";
import CodeField from "@/src/components/auth/CodeField";
import NewPassword from "@/src/components/auth/NewPassword";
import SendAgain from "@/src/components/auth/SendAgain";
import StageLine from "@/src/components/common/StageLine";
import { useCountdown } from "@/src/hooks/useCountdown";
import { homeFor } from "@/src/lib/roles";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { useForgotPasswordMutation, useLoginMutation, useResetPasswordMutation } from "@/src/redux/features/auth/authApi";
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
  const [step, setStep] = useState<"request" | "reset">(initialEmail && initialCode ? "reset" : "request");
  const [cooldown, setCooldown] = useCountdown();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [forgotPassword, { isLoading: requesting }] = useForgotPasswordMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();
  const [signIn, { isLoading: signingIn }] = useLoginMutation();

  const requestReset = async () => {
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    try {
      setError("");
      await forgotPassword({ email: email.trim() }).unwrap();
      setMessage("If there is an account for this email, a code is on its way.");
      setStep("reset");
      setCooldown(60);
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "We could not send a code. Try again in a moment."));
    }
  };

  const submitReset = async (form: FormData) => {
    const password = String(form.get("new-password") || ""), confirm = String(form.get("confirm-password") || "");
    if (!/^\d{6}$/.test(code)) {
      setError("Write the six digits from the email.");
      return;
    }
    if (password.length < 8 || password.length > 128 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError("Use 8 to 128 characters, with at least one letter and one number.");
      return;
    }
    if (password !== confirm) {
      setError("The two new passwords are not the same.");
      return;
    }
    try {
      setError("");
      await resetPassword({ email: email.trim(), code, newPassword: password }).unwrap();
      invalidatePendingRefresh();
      dispatch(logout());
      dispatch(baseApi.util.resetApiState());
    } catch (failure: unknown) {
      setError(apiErrorMessage(failure, "This code did not work. Send a new one if it is older than 10 minutes."));
      return;
    }
    toast.success("Your new password is saved.");
    try {
      const { data } = await signIn({ email: email.trim(), password }).unwrap();
      invalidatePendingRefresh();
      dispatch(setUser({ user: data.user, token: data.accessToken }));
      router.replace(homeFor(data.user.role));
    } catch { router.replace("/sign-in"); } // The password is changed either way.
  };

  const first = step === "request";
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void (first ? requestReset() : submitReset(new FormData(event.currentTarget))); };
  return (
    <AuthShell icon={KeyRound} title={first ? "Reset your password" : "Set a new password"} side="password"
      steps={<StageLine steps={["Email", "Code", "New password"]} at={first ? 0 : 1} />}
      intro={first ? "Write the email of your account, and we send you a code." : "Write the code from the email, then choose a new password."}>
      <form method="post" onSubmit={submit} className="flex flex-col gap-5">
        {message && !error && <Notice tone="success">{message}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        {first ? <Field id="reset-email" label="Email"><Input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field> : <>
          <Field id="reset-code" label="Code from the email"><Input id="reset-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{3} ?[0-9]{3}" title="The six digits from the email" required
            value={code.length > 3 ? `${code.slice(0, 3)} ${code.slice(3)}` : code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></Field>
          <NewPassword id="new-password" label="New password" />
          <NewPassword id="confirm-password" label="New password again" hint={false} />
        </>}
        <Button type="submit" size="lg" className="w-full" loading={first ? requesting : resetting || signingIn}>{first ? "Send the code" : "Save and sign in"}</Button>
        {!first && <SendAgain left={cooldown} sending={requesting} onSend={() => void requestReset()} />}
      </form>
      <Link href="/sign-in" className="self-start text-sm font-bold text-brand-700 hover:underline">Back to sign in</Link>
    </AuthShell>
  );
}
