import Link from "next/link";
import { Band } from "@/src/components/public/blocks";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import PublicPage from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";

const values = [
  ["Pay comes first", "A job cannot be published without a pay range. The same figures feed the salaries page, so anyone can compare."],
  ["No silent applications", "Every application shows its stage, and people hear from us when something changes."],
  ["Honest reviews, kept anonymous", "People can write about a workplace without giving their name. Our staff read each review before it is shown."],
  ["Problems get looked at", "Any job can be reported. A company gets its badge only after a check."],
];
const heading = "text-section font-bold tracking-[-.015em] text-ink";
export default function AboutPage() {
  return (
    <PublicPage className="bg-canvas">
      <section className="bg-white"><div className="jh-container flex flex-col gap-7 pt-14 pb-14 sm:pt-22 sm:pb-20">
        <h1 className="max-w-245 text-headline leading-[1.1] font-bold tracking-[-.045em] text-balance text-ink sm:text-intro lg:text-statement">Looking for a job takes time and hope. The least a website can do is tell the truth about it.</h1>
        <p className="max-w-160 text-tile leading-relaxed text-ink-soft">JobHub is a place to find work and to hire. Job seekers and employers see the same steps, the same dates and the same offer.</p></div></section>
      <Band labelledBy="values"><h2 id="values" className={heading}>What we hold on to</h2><dl>{values.map(([title, text]) => <div key={title} className="grid gap-x-12 gap-y-2 border-t border-line-strong py-7 lg:grid-cols-[2fr_3fr]"><dt className="text-2xl leading-snug font-bold text-ink">{title}</dt><dd className="max-w-140 text-prose leading-relaxed text-ink-soft">{text}</dd></div>)}</dl></Band>
      {/* The words in [brackets] and the photo have to come from the people who run the site. */}
      <Band white labelledBy="people"><div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[11fr_10fr]"><div className="grid aspect-4/3 place-items-center rounded-[calc(20px*var(--jh-corner))] bg-brand-100 font-bold text-brand-700">Team photo</div>
        <div className="flex flex-col items-start gap-4"><h2 id="people" className={heading}>Who is behind JobHub</h2><p className="text-prose leading-relaxed text-ink-soft">[Two or three sentences about the people, where they work and why they started.]</p><Link href="/contact" className={buttonVariants()}>Write to us</Link></div></div></Band>
      <ClosingBanner title="See what is open today" steps={[{ label: "Find jobs", href: "/job" }, { label: "Post a job", href: "/recruiter/create-job" }]} />
    </PublicPage>
  );
}
