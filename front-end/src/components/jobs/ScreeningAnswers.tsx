"use client";
import { ui } from "@/src/components/layout/workspaceUi";
import type { ScreeningQuestion } from "@/src/lib/screening";

const field = ui.field;
/** The browser checks required answers when the form is submitted; the server checks everything again. */
export default function ScreeningAnswers({ questions, answers, onChange }: {
  questions: ScreeningQuestion[]; answers: Record<string, string>; onChange: (id: string, answer: string) => void;
}) {
  if (!questions.length) return null;
  return <fieldset className="space-y-5"><legend className="text-sm font-semibold uppercase tracking-widest text-ink">Questions from the employer</legend>
    {questions.map((row) => {
      const id = row._id!, name = `screening-${id}`, value = answers[id] || "";
      const common = { id: name, name, required: row.required, value, className: field };
      const label = <>{row.question}{row.required ? <span aria-hidden className="text-red-600"> *</span> : <span className="font-normal text-gray-500"> (optional)</span>}</>;
      if (row.type === "yes_no") return <fieldset key={id}><legend className="mb-2 text-sm font-semibold text-gray-700">{label}</legend>
        <div className="flex gap-6">{["yes", "no"].map((option) => <label key={option} className="flex items-center gap-2 text-sm capitalize text-gray-700">
          <input type="radio" name={name} value={option} required={row.required} checked={value === option} onChange={() => onChange(id, option)} className="h-4 w-4 accent-brand" />{option}</label>)}</div></fieldset>;
      return <div key={id} className="space-y-2"><label htmlFor={name} className="block text-sm font-semibold text-gray-700">{label}</label>
        {row.type === "choice" ? <select {...common} onChange={(event) => onChange(id, event.target.value)}>
          <option value="">Choose an answer</option>{row.options.map((option) => <option key={option}>{option}</option>)}</select> :
          row.type === "number" ? <input {...common} type="number" min={0} step="any" onChange={(event) => onChange(id, event.target.value)} /> :
            <textarea {...common} maxLength={1500} rows={3} onChange={(event) => onChange(id, event.target.value)} />}</div>;
    })}
  </fieldset>;
}
