import FaqList from "@/src/components/public/FaqList";
import { Band } from "@/src/components/public/blocks";
import { FIRST_QUESTIONS } from "@/src/lib/faq";

export default function QuestionsSection() {
  return <Band white labelledBy="questions-heading"><div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_2fr]"><h2 id="questions-heading" className="text-group font-bold tracking-[-.015em] text-ink sm:text-section">Questions people ask</h2><FaqList questions={FIRST_QUESTIONS} /></div></Band>;
}
