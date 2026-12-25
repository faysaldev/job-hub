"use client";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { ui } from "@/src/components/layout/workspaceUi";
import type { ScreeningQuestion } from "@/src/lib/screening";

const field = ui.field;
/** The browser checks required answers when the form is submitted; the server checks everything again. */
export default function ScreeningAnswers({ questions, answers, onChange }: {
  questions: ScreeningQuestion[]; answers: Record<string, string>; onChange: (id: string, answer: string) => void;
}) {
  if (!questions.length) return null;
  return <fieldset className="space-y-5"><legend className="font-semibold text-ink">Questions from the employer</legend>
    {questions.map((row) => {
      const id = row._id!, name = `screening-${id}`, value = answers[id] || "";
      const common = { id: name, name, required: row.required, value, className: field };
      const label = <>{row.question}{row.required ? <span aria-hidden className="text-red-600"> *</span> : <span className="font-normal text-ink-soft"> (optional)</span>}</>;
      if (row.type === "yes_no") return <fieldset key={id}><legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
        <div className="flex gap-6">{["yes", "no"].map((option) => <label key={option} className="flex items-center gap-2 text-sm capitalize text-ink">
          <input type="radio" name={name} value={option} required={row.required} checked={value === option} onChange={() => onChange(id, option)} className="size-4" />{option}</label>)}</div></fieldset>;
      return <div key={id} className="space-y-2"><label htmlFor={name} className="block text-sm font-semibold text-ink">{label}</label>
        {row.type === "choice" ? <NativeSelect {...common} onChange={(event) => onChange(id, event.target.value)}>
          <option value="">Choose an answer</option>{row.options.map((option) => <option key={option}>{option}</option>)}</NativeSelect> :
          row.type === "number" ? <Input {...common} type="number" min={0} step="any" onChange={(event) => onChange(id, event.target.value)} /> :
            <Textarea {...common} maxLength={1500} rows={3} onChange={(event) => onChange(id, event.target.value)} />}</div>;
    })}
  </fieldset>;
}
