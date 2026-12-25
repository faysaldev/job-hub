import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/src/components/common/Logo";
import { pictures } from "@/src/components/home/StepsSection";

const sides = {
  seeker: { title: "Know where every application stands", text: "Stages, messages and interview times, kept in one place.", back: pictures.offer, front: pictures.interview },
  employer: { title: "From new applicant to signed offer", text: "Your team, your stages and your interviews, kept in one place.", back: pictures.post, front: pictures.applicants },
};

/** One frame for signing in, signing up, a lost password and a new email address. */
export default function AuthShell({ title, intro, side = "seeker", back = { href: "/", label: "Back to website" }, children, footer }: {
  title: string; intro: ReactNode; side?: keyof typeof sides; back?: { href: string; label: string }; children: ReactNode; footer?: ReactNode;
}) {
  const shown = sides[side];
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between gap-4"><Logo />
          <Link href={back.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"><ArrowLeft aria-hidden="true" className="size-4" />{back.label}</Link></header>
        <main id="main-content" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-3 leading-7 text-ink-soft">{intro}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-sm text-ink-soft">{footer}</div>}
        </main>
        <p className="text-center text-sm text-ink-soft">Having trouble? <Link href="/contact" className="font-medium text-ink underline">Contact us</Link></p>
      </div>
      <aside className="sticky top-0 hidden h-screen p-4 pl-0 lg:block">
        <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-brand px-10 pt-12 text-white xl:px-14 xl:pt-16">
          <div className="max-w-md"><p className="text-3xl font-semibold tracking-tight text-balance xl:text-4xl">{shown.title}</p><p className="mt-4 leading-7 text-brand-100">{shown.text}</p></div>
          <div key={side} aria-hidden="true" className="relative mx-auto h-[min(27rem,55vh)] w-full max-w-md">
            <div className="jh-rise absolute right-0 top-0"><div className="rotate-3">{shown.back}</div></div>
            <div className="jh-rise absolute left-0 top-36 [animation-delay:120ms]"><div className="-rotate-2">{shown.front}</div></div>
          </div>
        </div>
      </aside>
    </div>
  );
}
