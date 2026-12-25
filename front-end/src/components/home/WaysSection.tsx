import Link from "next/link";
import { Check } from "lucide-react";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";

const ways = [
  { title: "Looking for work", points: ["The pay range on every job", "Alerts for new jobs that fit your search", "One list that shows the stage of each application", "A profile you can hide or show"], actions: [["Find jobs", "/job"], ["How it works", "/how-it-works"]] },
  { title: "Hiring people", points: ["Your first job is free to post", "Your own questions for applicants", "Shared notes, stages and interviews for your team", "A careers page with all your open jobs"], actions: [["Work with us", "/employers"], ["See prices", "/pricing"]] },
];

export default function WaysSection() {
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="ways-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="ways-heading" title="Two ways to use JobHub" /></Reveal>
        <div className="grid gap-5 lg:grid-cols-2">
          {ways.map(({ title, points, actions }, index) => (
            <Reveal key={title} delay={index * 100} className="h-full"><div className="flex h-full flex-col rounded-3xl border border-line bg-white p-7 shadow-sm sm:p-10">
              <h3 className="text-2xl font-semibold tracking-tight text-ink">{title}</h3>
              <ul className="mt-6 mb-10 space-y-3.5">{points.map((point) => <li key={point} className="flex items-start gap-3 text-ink-soft"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand"><Check aria-hidden="true" className="size-3" /></span>{point}</li>)}</ul>
              <div className="mt-auto flex flex-wrap gap-3">{actions.map(([label, href], place) => <Link key={href} href={href} className={buttonVariants({ variant: place ? "outline" : "default" })}>{label}</Link>)}</div>
            </div></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
