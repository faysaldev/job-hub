import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = { brand: "bg-brand-100 text-brand", danger: "bg-danger-soft text-danger", ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn" };
/** The large round picture above a short message. */
export const IconRing = ({ icon: Icon, tone = "brand" }: { icon: LucideIcon; tone?: keyof typeof tones }) =>
  <span aria-hidden="true" className={cn("grid size-23 shrink-0 place-items-center rounded-full", tones[tone])}><Icon className="size-10.5" strokeWidth={1.8} /></span>;

/** A page with one message and the way on: a wrong address, a fault, something finished. */
export default function NoticePage({ picture, title, children, extra, actions, small }: { /** A long title, one step smaller. */ small?: boolean; picture: ReactNode; title: string; children: ReactNode; extra?: ReactNode; actions: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-180 flex-col items-center gap-5.5 px-4 py-22 text-center">
      {picture}<h1 className={`${small ? "text-headline leading-[1.15]" : "text-notice"} font-bold tracking-[-.025em] text-ink`}>{title}</h1>
      <div className="text-lg leading-relaxed text-ink-soft">{children}</div>{extra}
      <div className="flex flex-wrap justify-center gap-2.5">{actions}</div>
    </div>
  );
}
