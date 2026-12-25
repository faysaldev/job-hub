import type { Question } from "@/src/lib/faq";

/** Questions in one card. The first one of a page can start open. */
export default function FaqList({ questions, open = true }: { questions: Question[]; open?: boolean }) {
  return <div className="divide-y divide-line">{questions.map(({ question, answer }, index) => (
    <details key={question} open={open && index === 0} className="py-4.5"><summary className="min-h-8 cursor-pointer text-prose leading-normal font-bold text-ink marker:text-ink hover:text-brand">{question}</summary><p className="max-w-170 pt-2 text-field text-ink-soft">{answer}</p></details>))}</div>;
}
