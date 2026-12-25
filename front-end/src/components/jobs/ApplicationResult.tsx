import type { ReactNode } from "react";
import Link from "next/link";
import { CircleCheck, Clock, type LucideIcon } from "lucide-react";
import PublicPage from "@/src/components/public/PublicPage";
import { Button } from "@/src/components/ui/button";

/** The page after applying, with or without a payment. */
export default function ApplicationResult({ icon: Icon = CircleCheck, title, children, extra, next }: { icon?: LucideIcon; title: string; children: ReactNode; extra?: ReactNode; next: { title: string; items: Array<[string, string]> } }) {
  return (
    <PublicPage className="bg-canvas"><div className="jh-container jh-rise max-w-2xl py-16 sm:py-20">
      <section className="rounded-3xl border border-line bg-white p-7 text-center shadow-lg sm:p-12">
        <span className={`mx-auto grid size-16 place-items-center rounded-full ${Icon === Clock ? "bg-amber-50 text-amber-800" : "bg-brand-50 text-brand"}`}><Icon aria-hidden="true" className="size-8" /></span>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1><div role="status" className="mx-auto mt-4 max-w-md leading-7 text-ink-soft">{children}</div>{extra}
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Button asChild size="lg"><Link href="/job-seeker/applications">See my applications</Link></Button><Button asChild size="lg" variant="outline"><Link href="/job">Find more jobs</Link></Button></div>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8"><h2 className="text-lg font-semibold text-ink">{next.title}</h2>
        <dl className="mt-4 space-y-4">{next.items.map(([name, text]) => <div key={name}><dt className="font-medium text-ink">{name}</dt><dd className="mt-0.5 text-sm leading-6 text-ink-soft">{text}</dd></div>)}</dl></section>
    </div></PublicPage>
  );
}
