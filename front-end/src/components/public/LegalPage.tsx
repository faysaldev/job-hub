import type { ReactNode } from "react";
import PublicPage from "@/src/components/public/PublicPage";

/** `text` opens the section, `points` list the details, and `body` is for anything else. */
export interface LegalSection { id: string; title: string; text?: ReactNode; points?: ReactNode[]; body?: ReactNode }
/** Change this date whenever the words of one of the three legal pages change. */
const CHANGED = "25 December 2026";

export default function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <PublicPage>
      <div className="jh-container flex flex-wrap gap-x-18 gap-y-8 pt-16 pb-24">
        <nav aria-label="On this page" className="w-60 shrink-0 max-lg:w-full"><p className="mb-0.5 text-sm font-bold text-ink">On this page</p>
          <ul className="lg:sticky lg:top-24">{sections.map(({ id, title: name }) => <li key={id}><a href={`#${id}`} className="block py-2.25 text-field font-medium text-ink-soft transition-colors hover:text-brand-700">{name}</a></li>)}</ul></nav>
        <article className="flex max-w-180 min-w-0 flex-[1_1_520px] flex-col gap-9">
          <header className="flex flex-col gap-3"><h1 className="text-4xl font-bold tracking-[-.025em] text-ink sm:text-document">{title}</h1><p className="text-lg leading-relaxed text-ink-soft">{intro}</p><p className="text-note text-ink-soft">Last changed on {CHANGED}</p></header>
          {sections.map(({ id, title: name, text, points, body }) => <section key={id} id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-2.5"><h2 id={`${id}-title`} className="text-2xl leading-snug font-bold tracking-tight text-ink">{name}</h2>
            {text && <p className="text-article text-gray-700">{text}</p>}
            {points && <ul className="list-disc space-y-2 pl-5 text-article text-gray-700 marker:text-brand">{points.map((point, index) => <li key={index}>{point}</li>)}</ul>}{body}</section>)}
        </article>
      </div>
    </PublicPage>
  );
}
export const legalLink = "font-bold text-brand-700 underline underline-offset-2";
