import type { Metadata } from "next";
import Link from "next/link";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import FaqList from "@/src/components/public/FaqList";
import { buttonVariants } from "@/src/components/ui/button";
import { FAQ } from "@/src/lib/faq";

export const metadata: Metadata = { title: "Questions and answers", description: "Answers about searching for jobs, applying, posting jobs, plans, reviews and safety on JobHub.", alternates: { canonical: "/faq" } };
const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.flatMap(({ questions }) => questions).map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };
export default function Page() {
  return (
    <PublicPage className="bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <PageHero title={<>Questions and <Mark>answers</Mark></>} actions={FAQ.map(({ id, title }) => <a key={id} href={`#${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{title}</a>)} />
      <div className="bg-canvas pt-4 pb-20"><div className="jh-container max-w-3xl! space-y-14">
        {FAQ.map(({ id, title, questions }) => <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24"><h2 id={`${id}-heading`} className="mb-5 text-2xl font-semibold tracking-tight text-ink">{title}</h2><FaqList questions={questions} /></section>)}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm"><p className="font-semibold text-ink">Is your question missing?</p><Link href="/contact" className={buttonVariants()}>Ask us</Link></div>
      </div></div>
    </PublicPage>
  );
}
