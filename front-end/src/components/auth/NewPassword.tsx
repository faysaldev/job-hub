import { Field } from "@/src/components/ui/field";
import { PasswordInput } from "@/src/components/ui/password-input";

export const PASSWORD_HINT = "At least 8 characters, with a letter and a number";
/** A field for choosing a password. The API has the same rules. */
export default function NewPassword({ id, label, error, hint = true }: { id: string; label: string; error?: string; hint?: boolean }) {
  return <Field id={id} label={label} error={error} hint={hint && <span id={`${id}-hint`}>{PASSWORD_HINT}</span>}>
    <PasswordInput id={id} name={id} autoComplete="new-password" required minLength={8} maxLength={128} pattern="(?=.*[a-zA-Z])(?=.*\d).*" title={PASSWORD_HINT}
      aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} /></Field>;
}
