import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/src/components/feedback/LoadingStates";

export function Panel({ title, link, className, children }: { title: string; link?: { href: string; label: string }; className?: string; children: ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6", className)}>
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-ink">{title}</h2>
        {link && <Link href={link.href} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline">{link.label}<ArrowRight aria-hidden="true" className="size-3.5" /></Link>}</div>
      {children}
    </section>
  );
}

export function StatTile({ href, icon: Icon, label, value, note }: { href: string; icon: LucideIcon; label: string; value: ReactNode; note: ReactNode }) {
  return (
    <Link href={href} className="group flex min-w-0 flex-col rounded-2xl border border-line bg-white p-5 shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <span className="flex items-center justify-between gap-2 text-sm font-medium text-ink-soft">{label}<Icon aria-hidden="true" className="size-4.5 shrink-0 text-gray-400 transition-colors group-hover:text-brand" /></span>
      <span className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</span><span className="mt-1 text-sm text-ink-soft">{note}</span>
    </Link>
  );
}

export interface Todo { href: string; icon: LucideIcon; title: string; text: string }
/** What waits for this person. Says so when nothing does. */
export function TodoList({ items, done }: { items: Todo[]; done: string }) {
  if (!items.length) return <Quiet icon={CircleCheck}>{done}</Quiet>;
  return <ul className="-mx-2 space-y-1">{items.map(({ href, icon: Icon, title, text }) => (
    <li key={title}><Link href={href} className="group flex items-center gap-3.5 rounded-xl px-2 py-2.5 transition-colors hover:bg-gray-50">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand"><Icon aria-hidden="true" className="size-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-medium text-ink">{title}</span><span className="block text-sm text-ink-soft">{text}</span></span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-1" /></Link></li>))}</ul>;
}
export const Quiet = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) =>
  <div className="flex items-center gap-3.5 rounded-xl bg-canvas px-4 py-4 text-sm leading-6 text-ink-soft"><Icon aria-hidden="true" className="size-5 shrink-0 text-brand" /><div className="min-w-0">{children}</div></div>;

export interface NextInterview { _id: string; date: string; start_time: string; timeZone?: string; startAt?: string; type: "video" | "audio" | "in-person"; meet_link?: string }
const KIND = { video: "Video call", audio: "Phone call", "in-person": "In person" };
/** The day and time where the reader is. Interviews planned long ago only have the time that was typed. */
export function InterviewRow({ interview, title, text }: { interview: NextInterview; title: string; text?: string }) {
  const start = new Date(interview.startAt || interview.date), zone = interview.startAt ? undefined : "UTC";
  const time = interview.startAt ? start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : `${interview.start_time} ${interview.timeZone || ""}`.trim();
  return (
    <li className="flex items-center gap-4 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0">
      <span className="grid w-13 shrink-0 rounded-xl bg-canvas py-2 text-center"><span className="text-xs font-medium text-ink-soft">{start.toLocaleDateString(undefined, { month: "short", timeZone: zone })}</span><span className="text-lg leading-tight font-semibold text-ink">{start.toLocaleDateString(undefined, { day: "numeric", timeZone: zone })}</span></span>
      <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{title}</span><span className="block truncate text-sm text-ink-soft">{text ? `${text} · ` : ""}{time} · {KIND[interview.type]}</span></span>
      {interview.meet_link && /^https?:\/\//i.test(interview.meet_link) && <a href={interview.meet_link} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">Open link<span className="sr-only"> for {title}</span></a>}
    </li>
  );
}

export function DashboardLoading() {
  return <div role="status" className="space-y-6"><span className="sr-only">Loading your overview</span><div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[1, 2, 3, 4].map((key) => <Skeleton key={key} className="h-32" />)}</div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
}
