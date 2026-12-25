import { Plus } from "lucide-react";
import type { Question } from "@/src/lib/faq";

export default function FaqList({ questions }: { questions: Question[] }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white shadow-sm">
      {questions.map(({ question, answer }) => (
        <details key={question} className="group px-5 sm:px-6">
          <summary className="flex list-none items-center justify-between gap-4 py-5 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {question}<Plus aria-hidden="true" className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-45" />
          </summary>
          <p className="max-w-2xl pb-5 leading-7 text-ink-soft">{answer}</p>
        </details>
      ))}
    </div>
  );
}
