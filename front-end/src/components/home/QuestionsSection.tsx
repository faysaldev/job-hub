import Link from "next/link";
import Reveal from "@/src/components/motion/Reveal";
import FaqList from "@/src/components/public/FaqList";
import { SectionHeading } from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";
import { FIRST_QUESTIONS } from "@/src/lib/faq";

export default function QuestionsSection() {
  return (
    <section className="bg-white py-20 sm:py-28" aria-labelledby="questions-heading"><div className="jh-container max-w-3xl!">
      <Reveal><SectionHeading id="questions-heading" title="Questions people ask first" /></Reveal>
      <Reveal><FaqList questions={FIRST_QUESTIONS} /></Reveal>
      <div className="mt-8 text-center"><Link href="/faq" className={buttonVariants({ variant: "link" })}>Read all questions</Link></div>
    </div></section>
  );
}
