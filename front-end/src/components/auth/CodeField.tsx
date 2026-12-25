"use client";
import { useState, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/src/components/ui/input";

/** A click between the boxes writes at the end. A selection stays, so that a wrong code can be replaced at once. */
const toEnd = ({ currentTarget: field }: SyntheticEvent<HTMLInputElement>) => {
  const end = field.value.length;
  if (field.selectionStart === field.selectionEnd && field.selectionEnd !== end) field.setSelectionRange(end, end);
};
/** The six digits from an email. It is one field drawn as six boxes, so pasting and the phone's own suggestion both work. */
export default function CodeField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (code: string) => void }) {
  const [active, setActive] = useState(false), at = Math.min(value.length, 5);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-bold text-ink">{label}</label>
      <div className="relative">
        <div aria-hidden="true" className="grid grid-cols-6 gap-2.5">{Array.from({ length: 6 }, (_, index) => (
          <span key={index} className={cn("grid h-15 place-items-center rounded-xl border bg-white text-2xl font-bold text-ink transition-[border-color,box-shadow]", active && index === at ? "border-brand ring-3 ring-brand/20" : "border-line-strong")}>{value[index]}</span>))}</div>
        <Input id={id} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="The six digits from the email" required value={value}
          onFocus={() => setActive(true)} onBlur={() => setActive(false)} onSelect={toEnd}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))} className="absolute inset-0 h-full cursor-text opacity-0" />
      </div>
    </div>
  );
}
