import type { ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/src/components/ui/badge";

/* The building blocks the pages share: a band of the page, a card, and the small ways of showing facts. */

/** One band of a page. `white` ones stand out from the grey page. */
export function Band({ id, white, className, inner, label, labelledBy, children }: { id?: string; white?: boolean; className?: string; inner?: string; label?: string; labelledBy?: string; children: ReactNode }) {
  return <section id={id} aria-label={label} aria-labelledby={labelledBy} className={cn("py-18", white && "bg-white", className)}><div className={cn("jh-container flex flex-col gap-8", inner)}>{children}</div></section>;
}
export function BandHead({ id, title, children, action }: { id: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div className="flex min-w-0 flex-col gap-2"><h2 id={id} className="text-section leading-[1.3] font-bold tracking-[-.015em] text-ink">{title}</h2>
    {children && <p className="max-w-150 text-prose text-ink-soft">{children}</p>}</div>{action}</div>;
}
/** The opening of a public page: a centred heading on white. */
export function Intro({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return <section className="bg-white"><div className="jh-container flex flex-col items-center gap-4.5 pt-12 pb-10 text-center sm:pt-16 sm:pb-14">
    <h1 className="max-w-195 text-title font-bold tracking-[-.035em] text-ink sm:text-intro">{title}</h1>
    {text && <p className="max-w-145 text-balance text-lg leading-relaxed text-ink-soft">{text}</p>}{children}</div></section>;
}
/** A wide column and a narrow one, below each other on small screens. */
export const Columns = ({ main, side, className }: { main: ReactNode; side: ReactNode; className?: string }) =>
  <div className={cn("grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]", className)}><div className="flex min-w-0 flex-col gap-6">{main}</div><div className="flex min-w-0 flex-col gap-6">{side}</div></div>;

export function Panel({ id, as: Box = "section", title, note, action, className, children }: { id?: string; as?: "section" | "article" | "div"; title?: ReactNode; note?: ReactNode; action?: ReactNode; className?: string; children?: ReactNode }) {
  return <Box id={id} className={cn("flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6", className)}>
    {title && <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div className="min-w-0 space-y-0.5"><h2 className="text-lg leading-snug font-bold tracking-[-.015em] text-ink">{title}</h2>{note && <p className="text-note text-ink-soft">{note}</p>}</div>{action}</div>}{children}</Box>;
}
/** Rows inside one card, with a line between them. */
export const Rows = ({ children, className, label }: { children: ReactNode; className?: string; label?: string }) => <ul aria-label={label} className={cn("divide-y divide-line *:py-4.5", className)}>{children}</ul>;

export const Facts = ({ items, className }: { items: Array<[LucideIcon, ReactNode] | false | undefined | null | "" | 0>; className?: string }) =>
  <ul className={cn("flex flex-wrap gap-x-4.5 gap-y-1.5 text-sm font-medium text-ink-soft", className)}>{items.map((item, index) => item && item[1] ? <li key={index} className="flex min-w-0 items-center gap-1.5">{(([Icon, text]) => <><Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} /><span className="min-w-0 wrap-break-word">{text}</span></>)(item)}</li> : null)}</ul>;

export const Tags = ({ items, variant = "secondary", label, max = 99 }: { items?: string[]; variant?: "secondary" | "brand"; label?: string; max?: number }) => !items?.length ? null :
  <ul aria-label={label} className="flex flex-wrap gap-1.5">{items.slice(0, max).map((item) => <li key={item}><Badge variant={variant}>{item}</Badge></li>)}{items.length > max && <li><Badge variant={variant}>+{items.length - max}</Badge></li>}</ul>;

export const Ticks = ({ items, className }: { items: ReactNode[]; className?: string }) =>
  <ul className={cn("flex flex-col gap-2.5 text-field leading-normal text-ink", className)}>{items.map((item, index) => <li key={index} className="flex gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-brand" /><span className="min-w-0 wrap-break-word">{item}</span></li>)}</ul>;

type Pair = [name: string, value: ReactNode, note?: ReactNode];
export const Pairs = ({ items }: { items: Pair[] }) => <dl className="flex flex-col gap-2.5 text-sm">{items.filter(([, value]) => value).map(([name, value]) => <div key={name} className="flex justify-between gap-4"><dt className="text-ink-soft">{name}</dt><dd className="min-w-0 text-right font-bold wrap-break-word text-ink">{value}</dd></div>)}</dl>;

/** Figures share one card with lines between them, instead of a box each. */
export const Strip = ({ items }: { items: Pair[] }) => <dl className="overflow-hidden rounded-2xl border border-line bg-line shadow-sm"><div className="-mr-px -mb-px grid grid-cols-2 gap-px sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">{items.filter(([, value]) => value).map(([name, value, note]) =>
  <div key={name} className="flex flex-col gap-1 bg-white max-sm:last:odd:col-span-2 px-4 py-4 sm:px-6 sm:py-5"><dt className="text-note text-ink-soft">{name}</dt><dd className={`font-bold tracking-[-.02em] text-ink ${String(value).length > 7 ? "text-lg sm:text-window" : "text-2xl sm:text-3xl"}`}>{value}</dd>{note && <dd className="text-note text-ink-soft">{note}</dd>}</div>)}</div></dl>;

/** Amounts side by side as bars. The figure stands beside each one. */
export const Bars = ({ items, max, marks }: { items: Array<{ name: string; value: number; text?: string }>; max: number; marks?: string }) => <dl aria-label={marks} className="flex flex-col gap-3 text-sm">{items.map(({ name, value, text }) =>
  <div key={name} className="grid grid-cols-[minmax(70px,112px)_1fr_auto] items-center gap-3"><dt className="font-medium text-ink">{name}</dt><dd className="contents"><span aria-hidden="true" className="h-3.5"><span className="block h-3.5 rounded-r-xs bg-brand" style={{ width: `${Math.max(1, Math.min(100, value / max * 100))}%` }} /></span><span className="min-w-11 text-right font-bold tabular-nums text-ink">{text ?? value}</span></dd></div>)}</dl>;

/** How full something is. Amber when nothing is left. */
export const Meter = ({ value, max, label }: { value: number; max: number; label: string }) => { const full = value >= max && max > 0; return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} className={cn("h-2 overflow-hidden rounded-full", full ? "bg-warn-soft" : "bg-brand-100")}><span className={cn("block h-full rounded-full", full ? "bg-warn" : "bg-brand")} style={{ width: `${max > 0 ? Math.min(100, value / max * 100) : 0}%` }} /></div>; };

/** A picture with a name and one line below it. */
export const Who = ({ picture, name, note, small, className }: { picture: ReactNode; name: ReactNode; note?: ReactNode; small?: boolean; className?: string }) =>
  <div className={cn("flex min-w-0 items-center gap-3", className)}>{picture}<div className="min-w-0 flex-1"><p className={`leading-normal wrap-break-word sm:truncate font-bold text-ink ${small ? "text-sm" : "text-field"}`}>{name}</p>{note && <p className="text-note wrap-break-word text-ink-soft sm:truncate">{note}</p>}</div></div>;

export const textLink = "font-bold text-brand-700 underline-offset-4 hover:underline";
