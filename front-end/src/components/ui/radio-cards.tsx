import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One choice out of a few, each in its own card. */
export function RadioCards({ legend, hideLegend, name, value, disabled, options, className, onChange }: { /** How the cards stand beside each other. */ className?: string; legend: ReactNode; hideLegend?: boolean; name: string; value: string; disabled?: boolean; onChange: (value: string) => void;
  options: Array<{ value: string; label: ReactNode; note?: ReactNode }> }) {
  return <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2.5"><legend className={hideLegend ? "sr-only" : "pb-2.5 text-sm text-ink-soft"}>{legend}</legend>
    <div className={cn("flex min-w-0 flex-col gap-2.5", className)}>{options.map((option) => { const on = option.value === value; return <label key={option.value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-xl border-2 p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700", on ? "border-brand bg-brand-50" : "border-line bg-white hover:border-line-strong")}>
      <input type="radio" name={name} value={option.value} checked={on} onChange={() => onChange(option.value)} className="mt-0.5 size-4.75 shrink-0 accent-brand" />
      <span className="min-w-0 text-field leading-normal"><span className={cn("block wrap-break-word text-ink", option.note ? "font-bold" : "font-medium")}>{option.label}</span>{option.note && <span className="block text-note text-ink-soft">{option.note}</span>}</span></label>; })}</div>
  </fieldset>;
}
