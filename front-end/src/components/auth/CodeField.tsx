import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";

/** The six digits from an email. */
export default function CodeField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (code: string) => void }) {
  return <Field id={id} label={label}><Input id={id} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" className="text-lg font-semibold tracking-[.4em]"
    value={value} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))} /></Field>;
}
