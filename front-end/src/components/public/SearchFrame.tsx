"use client";
import type { ComponentProps, FormEvent, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/src/components/ui/input";

/** The search bar at the top of a list: one frame around its fields and button. */
export default function SearchFrame({ label, onSubmit, className, children }: { label: string; onSubmit: () => void; className?: string; children: ReactNode }) {
  return <form role="search" aria-label={label} onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit(); }}
    className={cn("jh-search flex w-full flex-wrap items-center gap-2.5 rounded-3xl border border-line-strong bg-white p-2.5 text-left shadow-lg *:max-sm:w-full", className)}>{children}</form>;
}
/** A field with a picture in front. Its label is only read out, so give it a clear placeholder. */
export function IconField({ icon: Icon, label, className, ...props }: { icon: LucideIcon; label: string; className?: string } & ComponentProps<typeof Input>) {
  return <div className={cn("relative min-w-0", className)}><Icon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-soft" strokeWidth={1.8} /><Input aria-label={label} placeholder={label} className="pl-10.5" {...props} /></div>;
}
