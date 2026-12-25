"use client";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/src/components/ui/dialog";

/** The filters on phones and tablets, over the whole screen. Choices act at once; the button says how many jobs are left. */
export default function FilterSheet({ children, label, canReset, onReset, onClose }: { children: ReactNode; label: string; canReset: boolean; onReset: () => void; onClose: () => void }) {
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogPortal><DialogOverlay />
    <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-[70] flex w-full flex-col bg-white shadow-2xl duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom sm:max-w-md">
      <div className="flex items-center justify-between border-b border-line px-4 py-3.5"><DialogTitle className="text-window font-bold tracking-[-.025em] text-ink">Filters</DialogTitle><DialogPrimitive.Close asChild><Button variant="outline" size="icon" aria-label="Close filters"><X /></Button></DialogPrimitive.Close></div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5.5">{children}</div>
      <div className="flex gap-2.5 border-t border-line px-4 py-3.5"><Button type="button" variant="outline" disabled={!canReset} onClick={onReset}>Clear</Button><Button className="flex-1" onClick={onClose}><span aria-live="polite">{label}</span></Button></div>
    </DialogPrimitive.Content></DialogPortal></Dialog>;
}
