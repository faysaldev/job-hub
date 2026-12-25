import { Star } from "lucide-react";
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="inline-flex shrink-0" role="img" aria-label={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map((step) =>
    <Star key={step} size={size} aria-hidden="true" className={value >= step - 0.25 ? "fill-amber-400 text-amber-400" : value >= step - 0.75 ? "fill-amber-200 text-amber-400" : "text-gray-300"} />)}</span>;
}
/** A radio group, so it works with a keyboard and a screen reader. */
export function StarInput({ name, label, value, onChange, required, hint, large }: { large?: boolean; name: string; label: string; value?: number; onChange: (value: number) => void; required?: boolean; hint?: string }) {
  return <fieldset><legend className="text-sm font-bold text-ink">{label}{!required && <span className="font-normal text-ink-soft"> (optional)</span>}</legend>
    <div className="mt-1 flex items-center">{[1, 2, 3, 4, 5].map((step) => <label key={step} className={`${large ? "grid size-11 place-items-center" : "p-0.5"} cursor-pointer rounded has-focus-visible:outline-2 has-focus-visible:outline-brand-700`}>
      <input type="radio" className="sr-only" name={name} value={step} required={required} checked={value === step} onChange={() => onChange(step)} aria-label={`${step} of 5`} />
      <Star size={large ? 32 : 24} aria-hidden="true" className={(value || 0) >= step ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"} /></label>)}
      {hint && <span className="ml-2 text-sm text-ink-soft">{hint}</span>}</div></fieldset>;
}
