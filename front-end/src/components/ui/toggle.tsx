"use client";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** An on and off switch with its label and one line about it. It works at once, without a save button. */
export function Toggle({ label, note, checked, disabled, onChange }: { label: ReactNode; note?: ReactNode; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return <div className="flex items-center justify-between gap-5"><div className="min-w-0 space-y-0.5"><label id={id} htmlFor={`${id}-switch`} className="block cursor-pointer text-field leading-snug font-bold text-ink">{label}</label>{note && <p id={`${id}-note`} className="text-note text-ink-soft">{note}</p>}</div>
    <button id={`${id}-switch`} type="button" role="switch" aria-checked={checked} aria-labelledby={id} aria-describedby={note ? `${id}-note` : undefined} disabled={disabled} onClick={() => onChange(!checked)} className="flex h-11 w-12 shrink-0 cursor-pointer items-center disabled:cursor-not-allowed disabled:opacity-50">
      <span className={cn("flex h-7 w-12 rounded-full p-0.75 transition-colors", checked ? "bg-brand" : "bg-gray-400")}><span className={cn("size-5.5 rounded-full bg-white transition-transform", checked && "translate-x-5")} /></span></button></div>;
}
