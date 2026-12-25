"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Intro } from "@/src/components/public/blocks";
import FaqList from "@/src/components/public/FaqList";
import { IconField } from "@/src/components/public/SearchFrame";
import { buttonVariants } from "@/src/components/ui/button";
import { useActiveSection } from "@/src/hooks/useActiveSection";
import { FAQ } from "@/src/lib/faq";

const IDS = FAQ.map(({ id }) => id);
/** All questions in groups. Searching keeps the ones that hold every word. */
export default function FaqSearch() {
  const [words, setWords] = useState(""), active = useActiveSection(IDS, "-25% 0px -60% 0px");
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = FAQ.map((group) => ({ ...group, questions: group.questions.filter(({ question, answer }) => wanted.every((word) => `${question} ${answer}`.toLowerCase().includes(word))) })).filter(({ questions }) => questions.length);
  return <>
    <Intro title="Questions and answers" text="Search, or open the one that sounds like yours."><div role="search" className="w-full max-w-130 text-left"><IconField icon={Search} label="Search questions" type="search" maxLength={80} value={words} onChange={(event) => setWords(event.target.value)} /></div></Intro>
    <div className="jh-container grid items-start gap-x-14 gap-y-6 pt-14 pb-18 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Groups of questions" className="flex flex-wrap gap-1 lg:sticky lg:top-24 lg:flex-col">{groups.map(({ id, title }) => <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined} className={`flex min-h-11 items-center rounded-control px-3.5 text-field font-bold transition-colors ${active === id ? "bg-brand-100 text-brand-700" : "text-ink-soft hover:text-ink"}`}>{title}</a>)}</nav>
      <div className="flex min-w-0 flex-col gap-10">
        <p role="status" className={groups.length ? "sr-only" : "text-field text-ink-soft"}>{!wanted.length ? "" : groups.length ? `${groups.reduce((sum, { questions }) => sum + questions.length, 0)} questions found` : `No question here holds “${words.trim()}”.`}</p>
        {groups.map(({ id, title, questions }, index) => <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24"><h2 id={`${id}-heading`} className="text-part font-bold tracking-[-.015em] text-ink">{title}</h2><FaqList questions={questions} open={!index || wanted.length > 0} /></section>)}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-6"><p className="text-prose font-bold text-ink">Is your question missing?</p><Link href="/contact" className={buttonVariants()}>Write to us</Link></div>
      </div></div></>;
}
