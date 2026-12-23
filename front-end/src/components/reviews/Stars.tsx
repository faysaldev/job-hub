import { Star } from "lucide-react";
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="inline-flex shrink-0" role="img" aria-label={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map((step) =>
    <Star key={step} size={size} aria-hidden="true" className={value >= step - 0.25 ? "fill-amber-400 text-amber-400" : value >= step - 0.75 ? "fill-amber-200 text-amber-400" : "text-slate-300"} />)}</span>;
}
/** A radio group, so it works with a keyboard and a screen reader. */
export function StarInput({ name, label, value, onChange, required, hint }: { name: string; label: string; value?: number; onChange: (value: number) => void; required?: boolean; hint?: string }) {
  return <fieldset><legend className="text-sm font-medium text-slate-700">{label}{!required && <span className="font-normal text-slate-500"> (optional)</span>}</legend>
    <div className="mt-1 flex items-center">{[1, 2, 3, 4, 5].map((step) => <label key={step} className="cursor-pointer rounded p-0.5 has-focus-visible:outline-2 has-focus-visible:outline-blue-700">
      <input type="radio" className="sr-only" name={name} value={step} required={required} checked={value === step} onChange={() => onChange(step)} aria-label={`${step} of 5`} />
      <Star size={24} aria-hidden="true" className={(value || 0) >= step ? "fill-amber-400 text-amber-400" : "text-slate-300"} /></label>)}
      {hint && <span className="ml-2 text-sm text-slate-600">{hint}</span>}</div></fieldset>;
}
