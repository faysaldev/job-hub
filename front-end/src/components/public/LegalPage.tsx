import type { ReactNode } from "react";
import Link from "next/link";
import PublicPage from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";

export interface LegalSection { id: string; title: string; points?: string[]; body?: ReactNode }
export default function LegalPage({ title, intro, sections, question }: { title: string; intro: string; sections: LegalSection[]; question: string }) {
  return (
    <PublicPage className="bg-canvas">
      <section className="border-b border-line bg-white py-14 sm:py-20"><div className="jh-container"><h1 className="text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1><p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">{intro}</p></div></section>
      <div className="jh-container grid grid-cols-1 gap-8 py-10 md:grid-cols-[220px_minmax(0,1fr)] md:py-14">
        <nav aria-label="On this page" className="h-fit md:sticky md:top-24"><p className="mb-2 px-3 text-sm font-semibold text-ink">On this page</p>
          <ul className="flex flex-wrap md:flex-col">{sections.map(({ id, title }) => <li key={id}><a href={`#${id}`} className="block rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-white hover:text-brand">{title}</a></li>)}</ul></nav>
        <div className="min-w-0 max-w-3xl space-y-5">
          {sections.map(({ id, title, points, body }) => <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8"><h2 id={`${id}-title`} className="text-xl font-semibold text-ink">{title}</h2>
            {points && <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-7 text-ink-soft marker:text-brand">{points.map((point) => <li key={point}>{point}</li>)}</ul>}{body}</section>)}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8"><p className="font-semibold text-ink">{question}</p><Link href="/contact" className={buttonVariants()}>Contact us</Link></section>
        </div>
      </div>
    </PublicPage>
  );
}
