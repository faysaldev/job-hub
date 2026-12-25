"use client";
import Link from "next/link";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/src/components/ui/button";

const box = "flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white p-8 text-center shadow-sm";

export function EmptyState({ title = "Nothing here yet", description = "New items will appear here when available.", actionLabel, actionHref, icon, children }: { title?: string; description?: string; actionLabel?: string; actionHref?: string; icon?: ReactNode; children?: ReactNode }) {
  return <div className={`${box} jh-empty`}><div className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand">{icon || <Inbox size={22} aria-hidden="true" />}</div>
    {title && <h2 className="text-lg font-semibold text-ink">{title}</h2>}{description && <p className="max-w-md text-sm leading-6 text-ink-soft">{description}</p>}
    {children && <div className="max-w-md text-sm leading-6 text-ink-soft">{children}</div>}
    {actionLabel && actionHref && <Button asChild className="mt-2"><Link href={actionHref}>{actionLabel}</Link></Button>}</div>;
}
export function ErrorState({ title = "Unable to load this content", description = "Please try again. If the issue continues, return to the previous page.", onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return <div role="alert" className={box}><div className="grid size-12 place-items-center rounded-full bg-red-50 text-destructive"><AlertCircle size={22} aria-hidden="true" /></div>
    <h2 className="text-lg font-semibold text-ink">{title}</h2><p className="max-w-md text-sm leading-6 text-ink-soft">{description}</p>
    {onRetry && <Button type="button" variant="outline" className="mt-2" onClick={onRetry}><RefreshCw /> Try again</Button>}</div>;
}
