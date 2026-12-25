import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, Check, Cloud, UserRound, type LucideIcon } from "lucide-react";
import Logo from "@/src/components/common/Logo";
import StageLine from "@/src/components/common/StageLine";
import { IconRing } from "@/src/components/feedback/NoticePage";

const Card = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-4 rounded-2xl bg-white p-5.5 text-ink shadow-lg">{children}</div>;
const Line = ({ picture, title, text }: { picture: ReactNode; title: string; text: string }) =>
  <div className="flex items-center gap-3">{picture}<div><p className="text-field leading-normal font-bold">{title}</p><p className="text-note text-ink-soft">{text}</p></div></div>;
const sign = "size-6 shrink-0 text-brand";

// Simple drawings of the real screens, with sample words. Screen readers skip them.
const follow = <>
  <Card><Line picture={<span className="grid size-10.5 shrink-0 place-items-center rounded-lg bg-brand text-white"><Cloud className="size-5.25" strokeWidth={1.8} /></span>} title="Senior frontend developer" text="Nimbus Labs" /><StageLine at={2} /></Card>
  <Card><Line picture={<CalendarCheck className={sign} strokeWidth={1.8} />} title="Interview on Tuesday at 10:30" text="In both calendars" /></Card>
</>;
const sides = {
  follow: { title: "Know where every application stands", cards: follow },
  confirm: { title: "One minute, and you are in", cards: follow },
  password: { title: "You will be back in a minute", cards: follow },
  profile: { title: "One profile for every application", cards: <>
    <Card><p className="text-field leading-normal font-bold">Your profile</p><span className="block h-2 overflow-hidden rounded-full bg-brand-100"><span className="block h-full w-3/4 rounded-full bg-brand" /></span>
      <ul className="flex flex-col gap-2.5 text-field">{["Work experience", "Skills", "Resume"].map((name) => <li key={name} className="flex gap-2.5"><Check className="mt-0.75 size-4.5 text-brand" strokeWidth={1.8} />{name}</li>)}</ul></Card>
    <Card><Line picture={<BadgeCheck className={sign} strokeWidth={1.8} />} title="SQL basics passed" text="Employers see the badge, never the score" /></Card>
  </> },
  hiring: { title: "Every applicant in one place", cards: <>
    <Card><Line picture={<span className="grid size-10.5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700"><UserRound className="size-5.25" strokeWidth={1.8} /></span>} title="A new applicant" text="Senior frontend developer" /><StageLine at={1} /></Card>
    <Card><Line picture={<CalendarCheck className={sign} strokeWidth={1.8} />} title="Interview on Tuesday at 10:30" text="In both calendars" /></Card>
  </> },
};

/** One frame for signing in, signing up, a lost password and a new email address. */
export default function AuthShell({ title, intro, icon, steps, side = "follow", children }: {
  title: string; intro?: ReactNode; icon?: LucideIcon; steps?: ReactNode; side?: keyof typeof sides; children: ReactNode;
}) {
  const shown = sides[side];
  return (
    <div className="flex min-h-screen bg-white">
      <main id="main-content" className="flex min-w-0 flex-[1_1_420px] flex-col px-4 pt-7 pb-10 sm:px-[clamp(1rem,4vw,3.5rem)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><Logo /><Link href="/" className="text-sm font-bold text-ink-soft hover:text-ink">Back to the website</Link></div>
        <div className="mx-auto flex w-full max-w-110 flex-1 flex-col justify-center gap-5 py-12">
          {icon && <IconRing icon={icon} />}
          <h1 className="text-form font-bold tracking-[-.025em] text-ink">{title}</h1>
          {steps}
          {intro && <p className="text-field text-ink-soft">{intro}</p>}
          {children}
        </div>
        <p className="text-center text-note text-ink-soft">Having trouble? <Link href="/contact" className="font-bold text-ink underline">Contact us</Link></p>
      </main>
      <aside className="sticky top-4 m-4 hidden h-[calc(100vh-2rem)] min-h-150 flex-[1_1_460px] flex-col justify-between gap-10 rounded-[24px] bg-brand p-14 text-white lg:flex">
        <p className="text-headline font-bold tracking-[-.015em]">{shown.title}</p>
        <div key={side} aria-hidden="true" className="jh-rise flex flex-col gap-4">{shown.cards}</div>
      </aside>
    </div>
  );
}
/** Links inside the text of these pages. */
export const authLink = "font-bold text-brand-700 underline";
