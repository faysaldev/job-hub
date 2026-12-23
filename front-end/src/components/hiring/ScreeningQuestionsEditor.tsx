"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { newQuestion, QUESTION_TYPES, type QuestionType, type ScreeningQuestion } from "@/src/lib/screening";

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-700";
const icon = "rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-blue-700";
const numeric = (value: string) => value === "" ? undefined : Math.max(0, Number(value));
const MAX = 10;

export default function ScreeningQuestionsEditor({ value, onChange, error }: {
  value: ScreeningQuestion[]; onChange: (next: ScreeningQuestion[]) => void; error?: string;
}) {
  const update = (index: number, change: Partial<ScreeningQuestion>) =>
    onChange(value.map((row, i) => i === index ? { ...row, ...change } : row));
  const move = (index: number, by: number) => {
    const next = [...value];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };
  return <section aria-labelledby="screening-heading" className="space-y-4">
    <div><h3 id="screening-heading" className="text-sm font-black text-[#163B5C]">Screening questions</h3>
      <p className="mt-1 text-sm text-[#516C83]">Candidates answer these when they apply. An answer that misses a must-have flags the application for you; nobody is rejected automatically, and candidates are not told which answers are must-haves.</p></div>
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    <ol className="space-y-4">{value.map((row, index) => {
      const options = row.options.map((option) => option.trim()).filter(Boolean);
      const mustHave = !!(row.knockout?.accept?.length || row.knockout?.min !== undefined || row.knockout?.max !== undefined);
      return <li key={row._id || index} className="space-y-3 rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] p-4">
        <div className="flex items-start gap-1">
          <label className="flex-1 text-xs font-semibold text-slate-600">Question {index + 1}
            <input className={`${field} mt-1`} maxLength={300} value={row.question} placeholder="e.g. How many years of React experience do you have?"
              onChange={(event) => update(index, { question: event.target.value })} /></label>
          <div className="mt-5 flex">
            <button type="button" className={icon} disabled={!index} onClick={() => move(index, -1)} aria-label={`Move question ${index + 1} up`}><ArrowUp size={16} /></button>
            <button type="button" className={icon} disabled={index === value.length - 1} onClick={() => move(index, 1)} aria-label={`Move question ${index + 1} down`}><ArrowDown size={16} /></button>
            <button type="button" className={icon} onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Remove question ${index + 1}`}><Trash2 size={16} /></button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600">Answer type
            <select className={`${field} mt-1`} value={row.type} onChange={(event) => update(index, { type: event.target.value as QuestionType, knockout: undefined })}>
              {Object.entries(QUESTION_TYPES).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></label>
          {row.type === "yes_no" && <label className="text-xs font-semibold text-slate-600">Must-have answer
            <select className={`${field} mt-1`} value={row.knockout?.accept?.[0] || ""}
              onChange={(event) => update(index, { knockout: event.target.value ? { accept: [event.target.value] } : undefined })}>
              <option value="">Any answer is fine</option><option value="yes">Yes</option><option value="no">No</option></select></label>}
          {row.type === "number" && <div className="grid grid-cols-2 gap-3">
            {(["min", "max"] as const).map((limit) => <label key={limit} className="text-xs font-semibold text-slate-600">Must be at {limit === "min" ? "least" : "most"}
              <input type="number" min={0} step="any" className={`${field} mt-1`} value={row.knockout?.[limit] ?? ""} placeholder="No limit"
                onChange={(event) => update(index, { knockout: { ...row.knockout, [limit]: numeric(event.target.value) } })} /></label>)}
          </div>}
        </div>
        {row.type === "choice" && <>
          <label className="block text-xs font-semibold text-slate-600">Options, one per line
            <textarea className={`${field} mt-1 min-h-24`} value={row.options.join("\n")} placeholder={"Day shift\nNight shift"}
              onChange={(event) => update(index, { options: event.target.value.split("\n") })} /></label>
          {options.length > 1 && <fieldset className="text-sm text-slate-700"><legend className="text-xs font-semibold text-slate-600">Must-have: accept only (optional)</legend>
            <div className="mt-1 flex flex-wrap gap-4">{[...new Set(options)].map((option) => <label key={option} className="flex items-center gap-2">
              <input type="checkbox" className="accent-[#163B5C]" checked={!!row.knockout?.accept?.includes(option)} onChange={(event) => {
                const accept = (row.knockout?.accept || []).filter((item) => item !== option && options.includes(item));
                if (event.target.checked) accept.push(option);
                update(index, { knockout: accept.length ? { accept } : undefined });
              }} />{option}</label>)}</div></fieldset>}
        </>}
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="accent-[#163B5C]" checked={row.required || mustHave} disabled={mustHave}
          onChange={(event) => update(index, { required: event.target.checked })} />Required{mustHave && " (always, for a must-have)"}</label>
      </li>;
    })}</ol>
    <button type="button" disabled={value.length >= MAX} onClick={() => onChange([...value, newQuestion()])}
      className="inline-flex items-center gap-2 rounded-xl border border-[#163B5C]/20 bg-white px-4 py-2 text-sm font-semibold text-[#163B5C] hover:bg-slate-50 disabled:opacity-50">
      <Plus size={16} />{value.length >= MAX ? `Limit of ${MAX} questions reached` : "Add a question"}</button>
  </section>;
}
