"use client";
import type { ReactNode } from "react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogTitle } from "@/src/components/ui/dialog";
import { SheetContent } from "@/src/components/ui/sheet";

/** The filters on phones and tablets. Choices act at once; the button says how many jobs are left. */
export default function FilterSheet({ children, label, onClose }: { children: ReactNode; label: string; onClose: () => void }) {
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <SheetContent side="left" aria-describedby={undefined} className="sm:max-w-md" footer={<Button size="lg" className="w-full" onClick={onClose}><span aria-live="polite">{label}</span></Button>}>
      <DialogTitle className="sr-only">Filter jobs</DialogTitle><div className="pt-6">{children}</div></SheetContent></Dialog>;
}
