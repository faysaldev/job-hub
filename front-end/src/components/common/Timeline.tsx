import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Things that happened, on one line. The first one is the newest and stands out. */
export default function Timeline({ items }: { items: Array<{ title: ReactNode; text?: ReactNode; when?: ReactNode }> }) {
  return <ol>{items.map(({ title, text, when }, index) => <li key={index} className="relative pb-5.5 pl-8 last:pb-0">
    {index < items.length - 1 && <span aria-hidden="true" className="absolute top-3 -bottom-1.5 left-1.75 w-0.75 bg-brand-200" />}
    <span aria-hidden="true" className={cn("absolute top-1 left-0 size-4.25 rounded-full", index ? "bg-brand" : "border-5 border-brand bg-white")} />
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5"><p className="text-field leading-normal font-bold text-ink">{title}</p>{when && <p className="text-note text-ink-soft">{when}</p>}</div>
    {text && <div className="text-note leading-normal text-ink-soft">{text}</div>}</li>)}</ol>;
}
