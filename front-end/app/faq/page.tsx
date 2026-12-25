import type { Metadata } from "next";
import PublicPage from "@/src/components/public/PublicPage";
import FaqSearch from "@/src/components/public/FaqSearch";
import { FAQ } from "@/src/lib/faq";

export const metadata: Metadata = { title: "Questions and answers", description: "Answers about searching for jobs, applying, posting jobs, plans, reviews and safety on JobHub.", alternates: { canonical: "/faq" } };
const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.flatMap(({ questions }) => questions).map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };
export default function Page() {
  return (
    <PublicPage className="bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <FaqSearch />
    </PublicPage>
  );
}
